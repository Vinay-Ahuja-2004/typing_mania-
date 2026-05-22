import React from "react";
import Leaderboard from "../components/Leaderboard.jsx";

export default function Lobby({ playerName, setPlayerName, onFind }) {
  const handle = (e) => {
    e.preventDefault();
    onFind();
  };

  return (
    <div className="lobby">
      <div className="lobby-hero">
        <h1 className="game-title">TYPING<br />MANIA</h1>
        <p className="game-sub">Real-time multiplayer typing race</p>
      </div>

      <form className="lobby-form" onSubmit={handle}>
        <input
          className="name-input"
          type="text"
          placeholder="Enter your name..."
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          maxLength={20}
        />
        <button className="btn-primary" type="submit">
          ⚡ Find Match
        </button>
      </form>

      <Leaderboard />
    </div>
  );
}
