import { Download, Shuffle, SlidersHorizontal, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import PresetPreview from "../components/PresetPreview";
import { usePresets } from "../lib/PresetsContext";
import type { PresetEntry } from "../lib/presets";

interface PresetRef {
  name: string;
  category: string;
}

interface MashRecipe {
  version: 1;
  a: PresetRef;
  b: PresetRef;
  blend: number;
}

const STORAGE_KEY = "masher:recipe:v1";

function toRef(preset: PresetEntry): PresetRef {
  return { name: preset.name, category: preset.category };
}

function matches(preset: PresetEntry, ref: PresetRef | null): boolean {
  return !!ref && preset.name === ref.name && preset.category === ref.category;
}

function isRecipe(value: unknown): value is MashRecipe {
  if (!value || typeof value !== "object") return false;
  const recipe = value as Partial<MashRecipe>;
  return (
    recipe.version === 1 &&
    typeof recipe.blend === "number" &&
    Number.isFinite(recipe.blend) &&
    recipe.blend >= 0 &&
    recipe.blend <= 100 &&
    typeof recipe.a?.name === "string" &&
    typeof recipe.a?.category === "string" &&
    typeof recipe.b?.name === "string" &&
    typeof recipe.b?.category === "string"
  );
}

function loadRecipe(): MashRecipe | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return isRecipe(value) ? value : null;
  } catch {
    return null;
  }
}

export default function MasherPage() {
  const { presets, loading, error } = usePresets();
  const [initialRecipe] = useState(loadRecipe);
  const [refA, setRefA] = useState<PresetRef | null>(initialRecipe?.a ?? null);
  const [refB, setRefB] = useState<PresetRef | null>(initialRecipe?.b ?? null);
  const [blend, setBlend] = useState(initialRecipe?.blend ?? 50);
  const [notice, setNotice] = useState("");

  const a =
    presets.find((preset) => matches(preset, refA)) ?? presets[0] ?? null;
  const b = presets.find((preset) => matches(preset, refB)) ?? presets[1] ?? a;
  const ready = !loading && !!a && !!b;

  useEffect(() => {
    if (!a || !b) return;
    try {
      const recipe: MashRecipe = {
        version: 1,
        a: toRef(a),
        b: toRef(b),
        blend,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recipe));
    } catch {
      // Browsers may disable localStorage; JSON export still works.
    }
  }, [a, b, blend]);

  const randomize = () => {
    if (presets.length < 2) return;
    const first = Math.floor(Math.random() * presets.length);
    const second =
      (first + 1 + Math.floor(Math.random() * (presets.length - 1))) %
      presets.length;
    setRefA(toRef(presets[first]));
    setRefB(toRef(presets[second]));
    setNotice("");
  };

  const swap = () => {
    if (!a || !b) return;
    setRefA(toRef(b));
    setRefB(toRef(a));
    setBlend(100 - blend);
    setNotice("");
  };

  const exportRecipe = () => {
    if (!a || !b) return;
    const recipe: MashRecipe = { version: 1, a: toRef(a), b: toRef(b), blend };
    const blob = new Blob([JSON.stringify(recipe, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "visualizer-mash-recipe.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Recipe exported as JSON. No source audio is included.");
  };

  const importRecipe = async (file: File | undefined) => {
    if (!file) return;
    try {
      const value: unknown = JSON.parse(await file.text());
      if (!isRecipe(value)) throw new Error("Not a valid v1 mash recipe.");
      const selectedA = presets.find((preset) => matches(preset, value.a));
      const selectedB = presets.find((preset) => matches(preset, value.b));
      if (!selectedA || !selectedB) {
        throw new Error(
          "A preset in this recipe is not in the currently loaded library.",
        );
      }
      setRefA(toRef(selectedA));
      setRefB(toRef(selectedB));
      setBlend(value.blend);
      setNotice("Recipe loaded.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Unable to import JSON.");
    }
  };

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <SlidersHorizontal size={20} className="text-fuchsia-400" />
            Visualizer Masher
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Experimental v1: composite two live MilkDrop renderers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={randomize}
            disabled={presets.length < 2}
            className="flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800 disabled:opacity-50"
          >
            <Shuffle size={15} /> Random pair
          </button>
          <button
            type="button"
            onClick={swap}
            disabled={!ready}
            className="rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800 disabled:opacity-50"
          >
            Swap A / B
          </button>
        </div>
      </div>

      {loading && (
        <p className="text-sm text-zinc-400">Loading MilkDrop presets…</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="space-y-1.5 text-sm text-zinc-300">
          <span className="font-medium">Preset A (base)</span>
          <select
            aria-label="Preset A"
            disabled={!ready}
            value={a?.index ?? ""}
            onChange={(event) => {
              const selected = presets.find(
                (preset) => preset.index === Number(event.target.value),
              );
              if (selected) setRefA(toRef(selected));
            }}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm"
          >
            {presets.map((preset) => (
              <option key={preset.index} value={preset.index}>
                {preset.name} — {preset.category}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm text-zinc-300">
          <span className="font-medium">Preset B (overlay)</span>
          <select
            aria-label="Preset B"
            disabled={!ready}
            value={b?.index ?? ""}
            onChange={(event) => {
              const selected = presets.find(
                (preset) => preset.index === Number(event.target.value),
              );
              if (selected) setRefB(toRef(selected));
            }}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm"
          >
            {presets.map((preset) => (
              <option key={preset.index} value={preset.index}>
                {preset.name} — {preset.category}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <label htmlFor="masher-blend" className="font-medium text-zinc-300">
            Blend
          </label>
          <span className="font-mono text-zinc-400">{blend}% B</span>
        </div>
        <input
          id="masher-blend"
          type="range"
          min={0}
          max={100}
          value={blend}
          onChange={(event) => setBlend(Number(event.target.value))}
          className="w-full accent-fuchsia-500"
          disabled={!ready}
        />
        <div className="flex justify-between text-xs text-zinc-500">
          <span>100% A</span>
          <span>50 / 50</span>
          <span>100% B</span>
        </div>
      </div>

      <div className="relative w-full aspect-video max-h-[70vh] bg-black rounded-xl border border-zinc-800 overflow-hidden">
        {ready ? (
          <>
            <div className="absolute inset-0">
              <PresetPreview preset={a} className="w-full h-full" />
            </div>
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ opacity: blend / 100 }}
            >
              <PresetPreview preset={b} className="w-full h-full" />
            </div>
          </>
        ) : (
          <div className="h-full flex items-center justify-center text-zinc-500">
            Waiting for the preset library
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={exportRecipe}
          disabled={!ready}
          className="flex items-center gap-2 rounded-lg bg-fuchsia-700 hover:bg-fuchsia-600 px-3 py-2 text-sm font-medium disabled:opacity-50"
        >
          <Download size={15} /> Export recipe
        </button>
        <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm cursor-pointer hover:bg-zinc-800">
          <Upload size={15} />
          Import recipe
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            disabled={!ready}
            onChange={(event) => {
              void importRecipe(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </label>
        <span role="status" className="text-xs text-zinc-400">
          {notice}
        </span>
      </div>
      <p className="text-xs text-zinc-500 max-w-3xl">
        This prototype uses the existing synthetic beat input, not Chrome tab
        audio yet. The two presets render independently and are blended by
        opacity; this does not merge their equations into a new MilkDrop preset.
        Your latest recipe is saved in this browser. Export JSON for a portable
        backup.
      </p>
    </div>
  );
}
