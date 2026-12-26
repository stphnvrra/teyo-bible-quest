export function QuestAtmosphere() {
  return (
    <div className="quest-atmosphere" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <span key={i}>✦</span>)}
    </div>
  );
}
