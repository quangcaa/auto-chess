import { lazy, Suspense } from "react";
import { Loading } from "@/components/Loading";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "@/guards/ProtectedRoute";
import PublicRoute from "@/guards/PublicRoute";
import { Navbar } from "@/components/layout/Navbar";

const Auth = lazy(() => import("@/screens/Auth").then((module) => ({ default: module.Auth })));
const Setting = lazy(() => import("@/screens/Setting").then((module) => ({ default: module.Setting })));
const Homepage = lazy(() => import("@/screens/Homepage").then((module) => ({ default: module.Homepage })));
const Puzzle = lazy(() => import("@/screens/Puzzle").then((module) => ({ default: module.Puzzle })));
const Game = lazy(() => import("@/screens/Game").then((module) => ({ default: module.Game })));
const Inbox = lazy(() => import("@/screens/Inbox").then((module) => ({ default: module.Inbox })));
const Forum = lazy(() => import("@/screens/Forum").then((module) => ({ default: module.Forum })));
const Profile = lazy(() => import("@/screens/Profile").then((module) => ({ default: module.Profile })));
const Admin = lazy(() => import("@/screens/Admin").then((module) => ({ default: module.Admin })));
const Report = lazy(() => import("@/screens/Report").then((module) => ({ default: module.Report })));
const PlayVsComputer = lazy(() => import("@/screens/Computer").then((module) => ({ default: module.PlayVsComputer })));
const SpectateGame = lazy(() => import("@/screens/SpectateGame").then((module) => ({ default: module.SpectateGame })));

function App() {
  return (
    <div className="h-screen bg-main-color flex flex-col">
      <Navbar />

      <div className="flex-grow overflow-auto">
        <Suspense fallback={<Loading />}>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicRoute />}>
              <Route path="/*" element={<Auth />} />
            </Route>

            {/* Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
              <Route path="/" element={<Homepage />} />
              <Route path="/setting" element={<Setting />} />
              <Route path="/game/:game_id" element={<Game />} />
              <Route path="/computer" element={<PlayVsComputer />} />
              <Route path="/puzzle" element={<Puzzle />} />
              <Route path="/inbox/:username?" element={<Inbox />} />
              <Route path="/@/:username" element={<Profile />} />
              <Route path="/forum/*" element={<Forum />} />
              <Route path="/report" element={<Report />} />
              <Route path="/spectate/:game_id" element={<SpectateGame />} />
            </Route>

            {/* Admin */}
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route path="/admin/*" element={<Admin />} />
            </Route>
          </Routes>
        </Suspense>
      </div>

      <Toaster />
    </div>
  );
}

export default App;
