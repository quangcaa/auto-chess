import { useCallback, useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { Chess } from "chess.js";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { useAuth } from "../contexts/AuthContext";
import { Loading } from "@/components/Loading";
import { Board } from "@/components/game/Board";
import { GameInfo } from "@/components/game/GameInfo";
import { ChatRoom } from "@/components/game/ChatRoom";
import { MoveList } from "@/components/game/MoveList";
import { Timer } from "@/components/game/Timer";
import { GAME_OVER, LEAVE_GAME, MOVE } from "@/constants/game";
import { FaRegFlag } from "react-icons/fa";

export const Game = () => {
  const { game_id } = useParams();
  return <GameSession key={game_id} />;
};

function GameSession() {
  const { game_id } = useParams();
  const { socket } = useAuth();
  const [game, setGame] = useState(() => new Chess());
  const [moves, setMoves] = useState([]);
  const [gameData, setGameData] = useState(null);
  const [timeData, setTimeData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [gameResult, setGameResult] = useState(null);
  const [activePlayer, setActivePlayer] = useState("w");
  const [selectedMove, setSelectedMove] = useState(0);
  const [clock, setClock] = useState(null);
  const [reload, setReload] = useState(0);
  const canResign = useRef(false);
  const isGameOver = gameResult !== null;
  const isViewingHistory = selectedMove < moves.length - 1;
  const gameId = gameData?.game_id;

  const sync = useCallback(() => {
    if (!socket?.connected || !gameId || isGameOver) return;
    socket.emit("sync_game", gameId, (state) => {
      if (!state) {
        // A game that ended while offline is now only available over HTTP.
        setReload((value) => value + 1);
        return;
      }
      const board = new Chess(state.fen);
      setGame(board);
      setMoves(state.moves);
      setActivePlayer(board.turn());
      setClock(state.clock);
    });
  }, [socket, gameId, isGameOver]);

  useEffect(() => {
    if (!socket) return;
    sync();
    socket.on("connect", sync);
    return () => { socket.off("connect", sync); };
  }, [socket, sync]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const fetchGame = async () => {
      try {
        const response = await api.get(`/game/${game_id}`, { signal });
        if (signal.aborted) return;

        const { game: data, clock: time } = response.data;
        setLoadError(null);
        const board = new Chess();
        if (data.pgn) board.loadPgn(data.pgn);
        setGame(board);
        setMoves(board.history());
        setActivePlayer(board.turn());
        setGameData(data);
        setTimeData(time);
        setClock((previous) => previous ?? {
          whiteTime: time.base_time,
          blackTime: time.base_time,
        });
        if (data.result) setGameResult(`${data.reason} • ${data.result}`);
      } catch (error) {
        if (!signal.aborted) setLoadError(error.response?.data?.message || "Unable to load game");
      }
    };

    fetchGame();
    return () => controller.abort();
  }, [game_id, reload]);

  useEffect(() => {
    if (!socket) return;

    const receiveMove = (move) => {
      const board = new Chess(move.after);
      setGame(board);
      setMoves((previous) => [...previous, move.san]);
      setActivePlayer(board.turn());
    };

    const finishGame = (result) => {
      canResign.current = false;
      setGameResult(result);
      toast(result);
    };

    socket.on(MOVE, receiveMove);
    socket.on("time_update", setClock);
    socket.on(GAME_OVER, finishGame);
    return () => {
      socket.off(MOVE, receiveMove);
      socket.off("time_update", setClock);
      socket.off(GAME_OVER, finishGame);
    };
  }, [socket]);

  useEffect(() => {
    canResign.current = Boolean(gameId && !isGameOver);
  }, [gameId, isGameOver]);

  useEffect(() => {
    return () => {
      if (socket && gameId && canResign.current) socket.emit(LEAVE_GAME, gameId);
    };
  }, [socket, gameId]);

  const leaveGame = () => {
    if (!canResign.current) return;
    canResign.current = false;
    socket.emit(LEAVE_GAME, gameId);
  };

  const handleViewHistory = (move, index) => {
    const board = new Chess();
    moves.slice(0, index + 1).forEach((san) => board.move(san));
    setGame(board);
    setSelectedMove(index);
  };

  useEffect(() => {
    setSelectedMove(moves.length - 1);
  }, [moves]);

  if (loadError) return <p>{loadError}</p>;
  if (!gameData || !socket) return <Loading />;

  const userId = Number(localStorage.getItem("user_id"));
  const playerColor = gameData.whitePlayer.user_id === userId ? "w" : "b";
  const renderClock = (color, position) => {
    const white = color === "w";
    const player = white ? gameData.whitePlayer : gameData.blackPlayer;
    const border = position === "top" ? "rounded-t-lg border-b" : "rounded-b-lg border-t";

    return (
      <div className={`flex justify-between items-center w-full font-semibold text-gray-700 bg-white py-1 px-4 text-lg border-gray-300 ${border}`}>
        <div>{player.username}</div>
        <Timer
          timeLeft={white ? clock.whiteTime : clock.blackTime}
          isActive={activePlayer === color}
          player={white ? "White" : "Black"}
        />
      </div>
    );
  };

  return (
    <div className="flex-grow flex flex-col m-2">
      <div className="flex-grow flex items-center justify-center">
        <div className="w-full max-w-screen-xl w-[80%] h-full">
          <div className="flex-grow flex flex-row justify-center h-full gap-4">
            {/* LEFT */}
            <div className="w-1/4 flex flex-col gap-4 flex-shrink-0">
              <div>
                <GameInfo
                  white={gameData.whitePlayer}
                  black={gameData.blackPlayer}
                  clock={timeData}
                  startTime={gameData.start_time}
                  gameResult={gameResult}
                />
              </div>
              {!isGameOver && (
                <div className="flex-grow h-64">
                  <ChatRoom game_id={gameId} />
                </div>
              )}
            </div>
            {/* MID */}
            <div className="w-2/4 h-full flex items-center justify-center flex-shrink-0 w-auto max-w-fit">
              <div>
                <Board
                  game={game}
                  setGame={setGame}
                  gameId={gameId}
                  socket={socket}
                  sync={sync}
                  setActivePlayer={setActivePlayer}
                  playerColor={playerColor}
                  setMoves={setMoves}
                  isViewingHistory={isViewingHistory}
                  isGameOver={isGameOver}
                />
              </div>
            </div>
            {/* RIGHT */}
            <div className="w-1/4 h-full flex flex-col flex-shrink-0">
              <div className={isGameOver ? "" : "border border-gray-300 rounded-lg mb-4"}>
                {!isGameOver && renderClock(playerColor === "w" ? "b" : "w", "top")}
                <MoveList
                  moves={moves}
                  handleViewHistory={handleViewHistory}
                  selected={selectedMove}
                  isGameOver={isGameOver}
                  end={isGameOver}
                />
                {!isGameOver && renderClock(playerColor, "bottom")}
              </div>
              {!isGameOver && (
                <div>
                  <button
                    aria-label="Resign"
                    onClick={leaveGame}
                    className="bg-red-500 hover:bg-red-600 shadow-lg text-white px-4 py-2 rounded"
                  >
                    <FaRegFlag title="Resign" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
