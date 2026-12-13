import { useCallback, useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import movesStore from "@/store/movesStore";
import { MoveList } from "@/components/puzzle/MoveList";

export const Puzzle = () => {
  const [data, setData] = useState(null);
  const [game, setGame] = useState(() => new Chess());
  const [isPuzzleSolved, setIsPuzzleSolved] = useState(false);
  const addMove = movesStore((state) => state.addMove);
  const setMoves = movesStore((state) => state.setMoves);
  const moves = movesStore((state) => state.moves);
  const [isWatchingHistory, setIsWatchingHistory] = useState(false);
  const [botMove, setBotMove] = useState(0);
  const [selectedMove, setSelectedMove] = useState(0);
  const [highlightSquares, setHighlightSquares] = useState({
    from: null,
    to: null,
    king: null,
  });
  const [botHightLightSquares, setBotHighLightSquares] = useState({
    from: null,
    to: null,
  });
  const [isSolution, setIsSolution] = useState(false);

  const [request, setRequest] = useState(0);
  const [failed, setFailed] = useState(false);
  const blackToMove = data?.color === "b";

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const load = async () => {
      setFailed(false);
      setData(null);
      let board = new Chess();
      let puzzle;
      try {
        const response = await fetch("https://lichess.org/api/puzzle/next", {
          signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
        });
        if (!response.ok) throw new Error("Puzzle service unavailable");
        const remote = await response.json();
        board.loadPgn(remote.game.pgn);
        if (!remote.puzzle?.solution?.length) throw new Error("Missing solution");
        puzzle = remote.puzzle;
      } catch {
        if (signal.aborted) return;
        const { data: local } = await api.get("/puzzle/training", { signal });
        board = new Chess(local.fen);
        board.move(local.moves[0]);
        puzzle = { ...local, solution: local.moves.slice(1) };
        board = new Chess(board.fen());
      }
      if (signal.aborted) return;
      const history = board.history({ verbose: true });
      const last = history.at(-1);
      setMoves(history);
      setIsPuzzleSolved(false);
      setIsWatchingHistory(false);
      setBotMove(0);
      setHighlightSquares({ from: null, to: null, king: null });
      setBotHighLightSquares({ from: last?.from, to: last?.to });
      setIsSolution(false);
      setSelectedMove(history.length - 1);
      setGame(board);
      setData({ puzzle, color: board.turn() });
    };
    load().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [request, setMoves]);

  useEffect(() => {
    const board = game.board();
    let kingPosition = null;

    board.forEach((row) => {
      row.forEach((square) => {
        if (square && square.type === "k" && square.color === game.turn()) {
          kingPosition = square.square;
        }
      });
    });

    const kingInCheck = game.inCheck();

    if (kingInCheck && kingPosition) {
      setHighlightSquares((prev) => ({
        ...prev,
        king: kingPosition,
      }));
    } else {
      setHighlightSquares((prev) => ({
        ...prev,
        king: null,
      }));
    }
  }, [game]);

  const handleViewHistory = (item, index) => {
    if (item === undefined) return;
    if (item === moves[moves.length - 1]) {
      setIsWatchingHistory(false);
    } else {
      setIsWatchingHistory(true);
    }
    const ownMove = item.color === data.color;
    const squares = { from: item.from, to: item.to };
    const empty = { from: null, to: null };
    setBotHighLightSquares(ownMove ? empty : squares);
    setHighlightSquares({ ...(ownMove ? squares : empty), king: null });
    setSelectedMove(index);
    setGame(new Chess(item.after));
  };

  const onDrop = useCallback(
    (source, target, piece) => {
      if (isPuzzleSolved) {
        toast.error("You have already solved the puzzle!");
        return false;
      }
      if (!data || isWatchingHistory) return false;
      const expected = data.puzzle.solution[botMove];
      if (expected?.slice(0, 4) !== source + target ||
          (expected[4] && expected[4] !== piece[1].toLowerCase())) {
        toast.error("Invalid move. Try again.");
        return false;
      }
      const newChess = new Chess(game.fen());
      const moveResult = newChess.move(expected);
      if (moveResult) {
        addMove(moveResult);
        setSelectedMove(selectedMove + 1);
        setGame(new Chess(newChess.fen()));
        setBotHighLightSquares({ from: null, to: null });

        if (data.puzzle.solution[botMove + 1]) {
          const from = data.puzzle.solution[botMove + 1].substring(0, 2);
          const to = data.puzzle.solution[botMove + 1].substring(2, 4);
          const botMoveResult = newChess.move({
            from,
            to,
            promotion: data.puzzle.solution[botMove + 1][4],
          });
          addMove(botMoveResult);
          setSelectedMove(selectedMove + 2);
          setBotMove(botMove + 2);
          setBotHighLightSquares({ from, to });
          if (!isSolution) {
            setHighlightSquares({ from: null, to: null, king: null });
          } else {
            setHighlightSquares({
              from: data.puzzle.solution[botMove + 2]?.substring(0, 2) || null,
              to: data.puzzle.solution[botMove + 2]?.substring(2, 4) || null,
              king: null,
            });
          }
          setGame(new Chess(newChess.fen()));
        }

        // Check for puzzle solution (example condition: checkmate)
        if (
          newChess.isCheckmate() ||
          botMove === data.puzzle.solution.length - 1
        ) {
          setIsPuzzleSolved(true);
          toast.success("Puzzle solved!");
        }
      } else {
        toast.error("Invalid move. Try again.");
      }

      return !!moveResult;
    },
    [
      game,
      isPuzzleSolved,
      isWatchingHistory,
      data,
      botMove,
      addMove,
      selectedMove,
      isSolution,
    ]
  );

  const handleGetHint = () => {
    if (isPuzzleSolved) {
      toast.error("You have already solved the puzzle!");
      return;
    }

    const currentMove = data?.puzzle.solution[botMove];

    if (!currentMove) {
      toast.error("No more hints available.");
      return;
    }

    const from = currentMove.substring(0, 2);
    const to = currentMove.substring(2, 4);

    setHighlightSquares({ from, to, king: null });

    toast.success(`Hint: Move from ${from} to ${to}`);
  };

  const chessboardMemo = useMemo(
    () => (
      <Chessboard
        position={game.fen()}
        onPieceDrop={onDrop}
        boardWidth={550}
        boardOrientation={
          blackToMove ? "black" : "white"
        }
        customBoardStyle={{
          borderRadius: "8px",
          boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.4)",
        }}
        customDarkSquareStyle={{ backgroundColor: "#779952" }}
        customLightSquareStyle={{ backgroundColor: "#edeed1" }}
        customDropSquareStyle={{
          boxShadow: "inset 0 0 1px 6px rgba(132,23,255,0.75)",
        }}
        customSquareStyles={{
          light: { backgroundColor: "#f0d9b5" },
          dark: { backgroundColor: "#b58863" },
          [`${botHightLightSquares.from}`]: {
            boxShadow: "inset 0 0 3px 3px blue",
          },
          [`${botHightLightSquares.to}`]: {
            boxShadow: "inset 0 0 3px 3px blue",
          },
          [`${highlightSquares.from}`]: {
            boxShadow: "inset 0 0 3px 3px yellow",
          },
          [`${highlightSquares.to}`]:
            game.get(highlightSquares.to) && !isWatchingHistory
              ? {
                  backgroundColor: "#7e42f5",
                }
              : {
                  boxShadow: "inset 0 0 3px 3px yellow",
                },
          [`${highlightSquares.king}`]: {
            boxShadow: "inset 0 0 10px 3px red",
          },
        }}
        arePiecesDraggable={!isPuzzleSolved} // Disable dragging if solved
      />
    ),
    [
      game,
      onDrop,
      isPuzzleSolved,
      blackToMove,
      highlightSquares,
      botHightLightSquares,
      isWatchingHistory,
    ]
  );

  if (failed) return <button onClick={() => setRequest((value) => value + 1)}>Retry puzzle</button>;
  if (!data) return <p>Loading puzzle…</p>;

  return (
    <div className="flex-grow flex flex-col">
      <div className="flex-grow flex items-center justify-center">
        <div className="w-full max-w-screen-xl w-[80%] h-full mt-2">
          <div className="flex-grow flex flex-row justify-center h-full gap-4">
            <div className="w-1/4 flex flex-col flex-shrink-0">
              {/* INFO */}
              <div className="p-2 bg-[#ffffff] rounded-lg shadow-lg flex flex-row items-center gap-2 border border-gray-300">
                <img
                  src="./puzzleicon.png"
                  alt="PUZZLE"
                  className="size-14 mr-1"
                />
                <div className="flex flex-col">
                  <span className="text-base flex gap-1">
                    Puzzle{" "}
                    <a
                      className="text-emerald-600 font-bold hover:text-emerald-800"
                      href={`https://lichess.org/training/${data?.puzzle.id}`}
                      target="_blank"
                    >
                      #{data?.puzzle.id}
                    </a>
                  </span>
                  <span className="text-base flex gap-1">
                    Rating{" "}
                    <p className="font-bold text-gray-600">
                      {data?.puzzle.rating}
                    </p>
                  </span>
                  {data.puzzle.plays != null && <span>Played <b>{data.puzzle.plays}</b> times</span>}
                </div>
              </div>
            </div>

            {/* CHESSBOARD */}
            <div className="w-2/4 h-full flex items-center justify-center flex-shrink-0 w-auto max-w-fit">
              {chessboardMemo}
            </div>

            <div className="flex-grow flex flex-col gap-4">
              {/* MOVE LIST */}
              <div className="flex-grow">
                <MoveList
                  handleViewHistory={handleViewHistory}
                  selected={selectedMove}
                />
              </div>

              {/* SOLUTION */}
              <div className="h-40 bg-[#F7F6F5] rounded-lg shadow-md flex flex-col items-center justify-center p-4 gap-4 border border-gray-300">
                <div className="flex items-center justify-center gap-6">
                  <img
                    src={
                      blackToMove
                        ? "./blackking.png"
                        : "./whiteking.png"
                    }
                    alt="Chess King Icon"
                    className="w-20 h-20 "
                  />
                  {/* Text */}
                  <div>
                    <p className="font-bold text-lg text-[#333]">Your turn</p>
                    <p className="text-sm text-[#666]">
                      Find the best move for{" "}
                      {blackToMove
                        ? "black"
                        : "white"}
                      .
                    </p>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex gap-4">
                  <button
                    onClick={handleGetHint}
                    className="text-[#779952] hover:text-emerald-800 font-medium"
                  >
                    Get a hint
                  </button>
                  <button
                    onClick={() => {
                      setIsSolution(true);
                      handleGetHint();
                    }}
                    className="text-[#779952] hover:text-emerald-800 font-medium p-2"
                  >
                    View the solution
                  </button>
                  <button
                    onClick={() => {
                      setRequest((value) => value + 1);
                    }}
                    disabled={!isPuzzleSolved}
                    className={
                      (isPuzzleSolved ? `text-[#779952] hover:text-emerald-800` : `text-[#8e9193]`) +
                      ` font-medium  p-2`
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Puzzle;