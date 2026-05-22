import React, { useEffect, useState } from "react";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";

export default function Leaderboard() {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${SERVER_URL}/api/leaderboard`)
      .then((r) => r.json())
      .then((d) => setScores(d.scores || []))
      .catch(() => setScores([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="lb-loading">Loading leaderboard...</p>;
  if (!scores.length) return <p className="lb-loading">No scores yet — be the first!</p>;

  return (
    <div className="leaderboard">
      <h3 className="lb-title">🏆 Top Scores</h3>
      <table className="lb-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Player</th>
            <th>WPM</th>
            <th>Accuracy</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((s, i) => (
            <tr key={s._id} className={i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : ""}>
              <td>{i + 1}</td>
              <td>{s.playerName}</td>
              <td>{s.wpm}</td>
              <td>{s.accuracy}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
