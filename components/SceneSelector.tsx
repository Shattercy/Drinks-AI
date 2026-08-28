const scenes = ["聚餐", "商务", "送礼", "自饮"];

export function SceneSelector() {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{scenes.map((scene, index) => <button className={`rounded-xl border px-4 py-4 text-left text-sm font-semibold ${index === 0 ? "border-wine-700 bg-wine-50 text-wine-900" : "border-stone-200 bg-white text-stone-700"}`} key={scene} type="button">{scene}</button>)}</div>;
}
