import MobileInspectionListener from "../components/MobileInspectionListener";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-[#050608] text-white">
      <Sidebar />

      <div className="ml-[250px] min-h-screen">
        <Topbar />

        <main className="px-8 py-7">
          <Outlet />
        </main>
      </div>
       <MobileInspectionListener />

    </div>
  );
}