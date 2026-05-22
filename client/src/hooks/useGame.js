import { useState, useEffect, useCallback, useRef } from "react";
import { socket } from "../utils/socket.js";

const INITIAL_STATE = {
  phase: "lobby",      // lobby | waiting | countdown | playing | finished
  roomId: null,
  paragraph: "",
  players: [],
  myProgress: 0,
  opponentProgress: 0,
  myWpm: 0,
  opponentWpm: 0,
  countdown: null,
  result: null,        // { isWinner, wpm, accuracy }
  opponentLeft: false,
  restartRequest: null,
};

export function useGame() {
  const [state, setState] = useState(INITIAL_STATE);
  const [playerName, setPlayerName] = useState("");
  const [typed, setTyped] = useState("");
  const startTimeRef = useRef(null);

  const patch = (updates) =>
    setState((prev) => ({ ...prev, ...updates }));

  useEffect(() => {
    socket.connect();

    socket.on("waiting", () => patch({ phase: "waiting" }));

    socket.on("match_found", ({ roomId, paragraph, players }) => {
      patch({ phase: "countdown", roomId, paragraph, players });
      setTyped("");
    });

    socket.on("countdown", ({ count }) => patch({ countdown: count }));

    socket.on("game_start", () => {
      startTimeRef.current = Date.now();
      patch({ phase: "playing", countdown: null });
    });

    socket.on("progress_update", ({ playerId, progress, wpm }) => {
      setState((prev) => {
        const isMe = playerId === socket.id;
        return {
          ...prev,
          myProgress: isMe ? progress : prev.myProgress,
          myWpm: isMe ? wpm : prev.myWpm,
          opponentProgress: !isMe ? progress : prev.opponentProgress,
          opponentWpm: !isMe ? wpm : prev.opponentWpm,
        };
      });
    });

    socket.on("player_finished", ({ isWinner, wpm, accuracy }) => {
      patch({ phase: "finished", result: { isWinner, wpm, accuracy } });
    });

    socket.on("opponent_finished", () => {});

    socket.on("opponent_left", () => patch({ opponentLeft: true, phase: "finished" }));

    socket.on("restart_requested", ({ by }) =>
      patch({ restartRequest: by })
    );

    socket.on("game_restart", ({ paragraph }) => {
      patch({
        phase: "countdown",
        paragraph,
        myProgress: 0,
        opponentProgress: 0,
        myWpm: 0,
        opponentWpm: 0,
        result: null,
        opponentLeft: false,
        restartRequest: null,
      });
      setTyped("");
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  const findMatch = useCallback(() => {
    socket.emit("find_match", { playerName: playerName || "Anonymous" });
  }, [playerName]);

  const handleTyping = useCallback(
    (value) => {
      setTyped(value);
      socket.emit("typing_update", { typed: value });
    },
    []
  );

  const requestRestart = useCallback(() => {
    socket.emit("request_restart");
  }, []);

  const acceptRestart = useCallback(() => {
    socket.emit("accept_restart");
    patch({ restartRequest: null });
  }, []);

  const goToLobby = useCallback(() => {
    setState(INITIAL_STATE);
    setTyped("");
  }, []);

  return {
    state,
    typed,
    playerName,
    setPlayerName,
    findMatch,
    handleTyping,
    requestRestart,
    acceptRestart,
    goToLobby,
  };
}
