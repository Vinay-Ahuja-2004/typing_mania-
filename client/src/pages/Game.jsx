import React from "react";
import ProgressBar from "../components/ProgressBar.jsx";
import TypingArea from "../components/TypingArea.jsx";

export default function Game({
  state,
  typed,
  playerName,
  handleTyping,
  requestRestart,
  acceptRestart,
  goToLobby,
}) {
  const { phase, paragraph, myProgress, opponentProgress, myWpm, opponentWpm,
    countdown, result, opponentLeft, restartRequest, players } = state;

  const myName = playerName || "You";
  const opponentName = players?.find((p) => p.id !== undefined && p.name !== myName)?.name || "Opponent";

  // ── Waiting ────────────────────────────────────────────────────────────────
  if (phase === "waiting") {
    return (
      <div className="center-screen">
        <div className="pulse-ring" />
        <h2 className="waiting-text">Finding opponent...</h2>
        <p className="waiting-sub">Matchmaking in progress</p>
      </div>
    );
  }

  // ── Countdown ─────────────────────────────────────────────────────────────
  if (phase === "countdown") {
    return (
      <div className="center-screen">
        <div className="countdown-num">{countdown ?? "GO!"}</div>
        <p className="waiting-sub">Get ready to type!</p>
      </div>
    );
  }

  // ── Finished ──────────────────────────────────────────────────────────────
  if (phase === "finished") {
    return (
      <div className="result-screen">
        {opponentLeft ? (
          <div className="result-card">
            <div className="result-emoji">🏃</div>
            <h2 className="result-title">Opponent Left</h2>
            <p className="result-sub">You win by default!</p>
          </div>
        ) : result ? (
          <div className="result-card">
            <div className="result-emoji">{result.isWinner ? "🏆" : "💪"}</div>
            <h2 className={`result-title ${result.isWinner ? "winner" : "loser"}`}>
              {result.isWinner ? "You Won!" : "You Lost!"}
            </h2>
            <div className="result-stats">
              <div className="stat-box">
                <span className="stat-val">{result.wpm}</span>
                <span className="stat-label">WPM</span>
              </div>
              <div className="stat-box">
                <span className="stat-val">{result.accuracy}%</span>
                <span className="stat-label">Accuracy</span>
              </div>
            </div>
          </div>
        ) : null}

        <div className="result-actions">
          {restartRequest ? (
            <div className="restart-request">
              <p><strong>{restartRequest}</strong> wants a rematch!</p>
              <button className="btn-primary" onClick={acceptRestart}>Accept Rematch</button>
            </div>
          ) : (
            <button className="btn-secondary" onClick={requestRestart}>
              🔄 Request Rematch
            </button>
          )}
          <button className="btn-ghost" onClick={goToLobby}>Back to Lobby</button>
        </div>
      </div>
    );
  }

  // ── Playing ───────────────────────────────────────────────────────────────
  return (
    <div className="game-screen">
      <div className="game-header">
        <span className="game-logo">TYPING MANIA</span>
        <div className="live-badge">● LIVE</div>
      </div>

      <div className="progress-section">
        <ProgressBar label={`${myName} (You)`} progress={myProgress} wpm={myWpm} isMe />
        <ProgressBar label={opponentName} progress={opponentProgress} wpm={opponentWpm} />
      </div>

      <TypingArea
        paragraph={paragraph}
        typed={typed}
        onChange={handleTyping}
        disabled={phase !== "playing"}
      />
    </div>
  );
}
