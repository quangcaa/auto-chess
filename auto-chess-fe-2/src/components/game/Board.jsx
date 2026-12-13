import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import toast from "react-hot-toast";

export const Board = ({
  game,
  setGame,
  gameId,
  socket,
  sync,
  setActivePlayer,
  playerColor,
  setMoves,
  isViewingHistory,
  isGameOver
}) => {
  const [moveFrom, setMoveFrom] = useState("");
  const [moveTo, setMoveTo] = useState(null);
  const [showPromotionDialog, setShowPromotionDialog] = useState(false);
  const [optionSquares, setOptionSquares] = useState({});

  const movePending = useRef(false);

  function getMoveOptions(square) {
    const moves = game.moves({
      square,
      verbose: true,
    });
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }
    const newSquares = {};
    moves.forEach((move) => {
      newSquares[move.to] = {
        background:
          game.get(move.to) &&
          game.get(move.to).color !== game.get(square).color
            ? "radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)"
            : "radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)",
        borderRadius: "50%",
      };
    });
    newSquares[square] = {
      background: "rgba(255, 255, 0, 0.4)",
    };
    setOptionSquares(newSquares);
    return true;
  }

  function onSquareClick(square) {
    if (isViewingHistory || isGameOver || movePending.current || game.turn() !== playerColor) {
      return;
    }

    // from square
    if (!moveFrom) {
      // check if square is their piece
      const piece = game.get(square);
      if (!piece || piece.color !== playerColor) {
        return;
      }

      const hasMoveOptions = getMoveOptions(square);
      if (hasMoveOptions) setMoveFrom(square);
      return;
    }

    // to square
    if (!moveTo) {
      // check if valid move before showing dialog
      const moves = game.moves({
        square: moveFrom,
        verbose: true,
      });
      const foundMove = moves.find(
        (m) => m.from === moveFrom && m.to === square
      );
      // not a valid move
      if (!foundMove) {
        // check if clicked on new piece
        const hasMoveOptions = getMoveOptions(square);
        // if new piece, setMoveFrom, otherwise clear moveFrom
        setMoveFrom(hasMoveOptions ? square : "");
        return;
      }

      if (foundMove.promotion) {
        setMoveTo(square);
        setShowPromotionDialog(true);
        return;
      }

      submitMove(square);
    }
  }

  function submitMove(to, promotion = "q") {
    const nextGame = new Chess(game.fen());
    const move = nextGame.move({ from: moveFrom, to, promotion });
    movePending.current = true;

    socket.timeout(10000).emit("move", { game_id: gameId, move }, (error, response) => {
      movePending.current = false;
      if (error) {
        toast.error("Move confirmation timed out");
        sync();
        return;
      }
      if (!response.success) {
        toast.error(response.message || "Invalid move");
        return;
      }

      setGame(nextGame);
      setMoves((previous) => [...previous, move.san]);
      setActivePlayer(nextGame.turn());
    });
    clearSelection();
  }

  function clearSelection() {
    setMoveFrom("");
    setMoveTo(null);
    setShowPromotionDialog(false);
    setOptionSquares({});
  }

  function onPromotionPieceSelect(piece) {
    if (!piece || isGameOver || isViewingHistory || movePending.current) {
      clearSelection();
      return false;
    }

    submitMove(moveTo, piece[1].toLowerCase());
    return true;
  }

  return (
    <Chessboard
      position={game.fen()}
      animationDuration={500}
      boardWidth={550}
      arePiecesDraggable={false}
      onSquareClick={onSquareClick}
      onPromotionPieceSelect={onPromotionPieceSelect}
      boardOrientation={playerColor === "w" ? "white" : "black"}
      customArrowColor={"#102081"}
      customNotationStyle={{
        fontSize: "11px",
        fontWeight: "bold",
        fontFamily: "'Roboto', sans-serif",
      }}
      customBoardStyle={{
        borderRadius: "8px",
        boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.4)",
      }}
      customDarkSquareStyle={{ backgroundColor: "#779952" }}
      customLightSquareStyle={{ backgroundColor: "#edeed1" }}
      customSquareStyles={{
        ...optionSquares,
      }}
      promotionToSquare={moveTo}
      showPromotionDialog={showPromotionDialog}
      promotionDialogVariant={"modal"}
    />
  );
};

Board.propTypes = {
  setMoves: PropTypes.func.isRequired,
  game: PropTypes.instanceOf(Chess).isRequired,
  setGame: PropTypes.func.isRequired,
  gameId: PropTypes.string.isRequired,
  socket: PropTypes.object.isRequired,
  sync: PropTypes.func.isRequired,
  setActivePlayer: PropTypes.func.isRequired,
  playerColor: PropTypes.string.isRequired,
  isViewingHistory: PropTypes.bool.isRequired,
  isGameOver: PropTypes.bool.isRequired,
};
