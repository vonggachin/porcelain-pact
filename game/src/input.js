// input.js — keyboard and mouse wiring. Keys 1-7 play hand cards,
// E/Enter ends the turn, H toggles help, M mutes; buttons mirror the keys.

export function bindInput(handlers) {
  const $ = (id) => document.getElementById(id);

  document.querySelectorAll('.diffBtn').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onPickDifficulty(btn.dataset.difficulty, btn));
  });
  $('startBtn').addEventListener('click', handlers.onStart);
  $('againBtn').addEventListener('click', handlers.onStart);
  $('endTitleBtn').addEventListener('click', handlers.onBackToTitle);
  $('endTurnBtn').addEventListener('click', handlers.onEndTurn);
  $('helpBtn').addEventListener('click', handlers.onToggleHelp);
  $('titleHelpBtn').addEventListener('click', handlers.onToggleHelp);
  $('closeHelpBtn').addEventListener('click', handlers.onToggleHelp);
  $('muteBtn').addEventListener('click', handlers.onToggleMute);
  $('helpOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'helpOverlay') handlers.onToggleHelp();
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handlers.onPlayCard(Number(key) - 1);
    else if (key === 'e' || key === 'enter') handlers.onEndTurn();
    else if (key === 'h') handlers.onToggleHelp();
    else if (key === 'm') handlers.onToggleMute();
    else if (key === 'escape') handlers.onCloseHelp();
  });
}
