import { useEffect, useState } from "react";
import PropTypes from "prop-types";

export const Timer = ({ timeLeft, isActive, player }) => {
  const [remaining, setRemaining] = useState(timeLeft);

  useEffect(() => {
    setRemaining(timeLeft);
    if (!isActive || timeLeft <= 0) return;

    // Only the server decides the result. Keep the display accurate after inactive tabs resume.
    const deadline = performance.now() + timeLeft;
    const timer = setInterval(() => {
      const next = Math.max(0, deadline - performance.now());
      setRemaining(next);
      if (next === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, isActive]);

  const formatTime = (milliseconds) => {
    const totalSeconds = Math.ceil(milliseconds / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  return (
    <div
      aria-label={player}
      className={`timer ${
        isActive ? "text-green-500 font-bold" : "text-gray-500"
      }`}
    >
      <p className="text-2xl">{formatTime(remaining)}</p>
    </div>
  );
};

Timer.propTypes = {
  timeLeft: PropTypes.number.isRequired,
  isActive: PropTypes.bool.isRequired,
  player: PropTypes.string.isRequired,
};
