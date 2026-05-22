import React from "react";

export default function ProgressBar({ label, progress, wpm, isMe }) {
  return (
    <div className={`progress-card ${isMe ? "me" : "opponent"}`}>
      <div className="progress-header">
        <span className="progress-label">{label}</span>
        <span className="progress-wpm">{wpm} <small>WPM</small></span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
        <span className="progress-pct">{progress}%</span>
      </div>
    </div>
  );
}
