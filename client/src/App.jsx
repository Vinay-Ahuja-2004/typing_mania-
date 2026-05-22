import React from "react";
import { useGame } from "./hooks/useGame.js";
import Lobby from "./pages/Lobby.jsx";
import Game from "./pages/Game.jsx";

export default function App() {
  const {
    state,
    typed,
    playerName,
    setPlayerName,
    findMatch,
    handleTyping,
    requestRestart,
    acceptRestart,
    goToLobby,
  } = useGame();

  const inGame = state.phase !== "lobby";

  return (
    <div className="app">
      {!inGame ? (
        <Lobby
          playerName={playerName}
          setPlayerName={setPlayerName}
          onFind={findMatch}
        />
      ) : (
        <Game
          state={state}
          typed={typed}
          playerName={playerName}
          handleTyping={handleTyping}
          requestRestart={requestRestart}
          acceptRestart={acceptRestart}
          goToLobby={goToLobby}
        />
      )}
    </div>
  );
}
