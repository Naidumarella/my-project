import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";

function CoachDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("attendance");
  const [players, setPlayers] = useState([]);
  const [coachInfo, setCoachInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState("");
  const [playerAttendanceRecords, setPlayerAttendanceRecords] = useState([]);
  const [coachTournamentData, setCoachTournamentData] = useState({

    tournaments: [],
    eligibleAssignedPlayers: [],
    notifications: [],
  });
  const [selectedPerformancePlayer, setSelectedPerformancePlayer] = useState(null);
const [showPerformancePopup, setShowPerformancePopup] = useState(false);

  const token = localStorage.getItem("token");
  const userName = localStorage.getItem("userName");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userEmail");
    navigate("/login", { replace: true });
  };

  const loadDashboardData = useCallback(async () => {
    try {
      const [profileRes, playersRes, tournamentsRes, attendanceRes] =
        await Promise.all([
          fetch(apiUrl("/api/users/me"), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl("/api/users/players"), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl("/api/tournaments/coach"), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl("/api/users/player-attendance"), {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const profileData = await profileRes.json();
        const playersData = await playersRes.json();
        const tournamentsData = await tournamentsRes.json();
        const attendanceData = await attendanceRes.json();

        if (!profileRes.ok) {
          navigate("/login", { replace: true });
          return;
        }

        setCoachInfo(profileData);
        setPlayers(Array.isArray(playersData) ? playersData : []);
        setPlayerAttendanceRecords(
          Array.isArray(attendanceData) ? attendanceData : []
        );

        setCoachTournamentData({
          tournaments: Array.isArray(tournamentsData?.tournaments)
            ? tournamentsData.tournaments
            : [],
          eligibleAssignedPlayers: Array.isArray(
            tournamentsData?.eligibleAssignedPlayers
          )
            ? tournamentsData.eligibleAssignedPlayers
            : [],
          notifications: Array.isArray(tournamentsData?.notifications)
            ? tournamentsData.notifications
            : [],
        });
    } catch (error) {
      console.log(error);
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate, token]);

  useEffect(() => {
    const userRole = localStorage.getItem("userRole");

    if (userRole !== "coach" || !token) {
      navigate("/login", { replace: true });
      return;
    }

    loadDashboardData();
  }, [loadDashboardData, navigate, token]);

  const assignedPlayers = useMemo(() => {
    if (!coachInfo?.email) return [];

    return players.filter(
      (player) =>
        Array.isArray(player.assignedCoaches) &&
        player.assignedCoaches
          .map((email) => email?.toLowerCase())
          .includes(coachInfo.email?.toLowerCase())
    );
  }, [players, coachInfo]);

  const averageAttendance = assignedPlayers.length
    ? Math.round(
        assignedPlayers.reduce(
          (sum, p) => sum + (p.attendance?.percentage || 0),
          0
        ) / assignedPlayers.length
      )
    : 0;

  const presentMarks = assignedPlayers.reduce(
    (sum, p) => sum + (p.attendance?.present || 0),
    0
  );

  const absentMarks = assignedPlayers.reduce(
    (sum, p) => sum + (p.attendance?.absent || 0),
    0
  );

  const isSameMonth = (dateValue, referenceDate = new Date()) => {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return false;

    return (
      d.getFullYear() === referenceDate.getFullYear() &&
      d.getMonth() === referenceDate.getMonth()
    );
  };

  const assignedPlayerIds = useMemo(() => {
    return assignedPlayers.map((player) => player.playerId);
  }, [assignedPlayers]);

  const coachAttendanceOnly = useMemo(() => {
    return playerAttendanceRecords.filter((item) =>
      assignedPlayerIds.includes(item.playerId)
    );
  }, [playerAttendanceRecords, assignedPlayerIds]);

  const monthlyAttendanceStats = useMemo(() => {
    const monthlyRecords = coachAttendanceOnly.filter((item) =>
      isSameMonth(item.date)
    );

    const present = monthlyRecords.filter(
      (item) => item.status === "Present"
    ).length;

    const absent = monthlyRecords.filter(
      (item) => item.status === "Absent"
    ).length;

    const total = monthlyRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return { present, absent, total, percentage };
  }, [coachAttendanceOnly]);

  const attendanceTableRecords = useMemo(() => {
    return coachAttendanceOnly
      .map((item, index) => {
        const matchedPlayer = assignedPlayers.find(
          (player) => player.playerId === item.playerId
        );

        return {
          id: index + 1,
          playerName:
            item.playerName ||
            item.fullName ||
            matchedPlayer?.fullName ||
            "-",
          date: new Date(item.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          session: item.session || "Morning",
          status: item.status,
          rawDate: item.date,
        };
      })
      .sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
  }, [coachAttendanceOnly, assignedPlayers]);

  const sidebarItems = [
    { key: "profile", label: "My Profile", icon: "" },
    { key: "attendance", label: "Attendance", icon: "" },
    { key: "performance", label: "Performance", icon: "" },
    { key: "training", label: "Training Plan", icon: "" },
    { key: "tournaments", label: "Tournaments", icon: "" },

  ];

  const renderPlayerPhoto = (player, size = "w-14 h-14") => {
    if (player?.profilePhoto) {
      return (
        <img
          src={player.profilePhoto}
          alt={player.fullName || "Player"}
          className={`${size} rounded-2xl object-cover border border-gray-200 shadow-sm`}
        />
      );
    }

    return (
      <div
        className={`${size} rounded-2xl bg-green-100 text-green-700 flex items-center justify-center font-bold border border-green-200 shadow-sm`}
      >
        {player?.fullName?.charAt(0)?.toUpperCase() || "P"}
      </div>
    );
  };

  const markPlayerAttendance = async (playerId, status) => {
    try {
      setMarkingId(`${playerId}-${status}`);

      const res = await fetch(
        apiUrl("/api/users/admin/player-attendance"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            playerId,
            status,
            date: new Date().toISOString().split("T")[0],
            session: "Morning",
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Attendance update failed");
        return;
      }

      await loadDashboardData();
    } catch (error) {
      console.log(error);
      alert("Server error");
    } finally {
      setMarkingId("");
    }
  };

  const updatePerformance = async (playerId, payload) => {
    try {
      const res = await fetch(
        apiUrl(`/api/users/admin/update-performance/${playerId}`),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Performance update failed");
        return;
      }

      await loadDashboardData();
    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  const statusOptions = [
    "Excellent",
    "Good",
    "Average",
    "Needs Improvement",
  ];

  const openPerformancePopup = (player) => {
  setSelectedPerformancePlayer(player);
  setShowPerformancePopup(true);
};

const closePerformancePopup = () => {
  setSelectedPerformancePlayer(null);
  setShowPerformancePopup(false);
};

  const renderContent = () => {
   if (activeTab === "tournaments") {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Tournaments</h3>
          <p className="text-sm text-slate-500 mt-1">
            View notifications, eligible students and assigned tournament details.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
          <p className="text-sm text-slate-600 font-medium">Notifications</p>
          <h4 className="text-2xl font-bold text-blue-700 mt-1">
            {coachTournamentData.notifications.length}
          </h4>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
          <p className="text-sm text-slate-600 font-medium">Eligible Players</p>
          <h4 className="text-2xl font-bold text-green-700 mt-1">
            {coachTournamentData.eligibleAssignedPlayers.length}
          </h4>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4">
          <p className="text-sm text-slate-600 font-medium">Player Tournaments</p>
          <h4 className="text-2xl font-bold text-purple-700 mt-1">
            {coachTournamentData.tournaments.length}
          </h4>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-[24px] p-4 md:p-5">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <h4 className="text-xl font-bold text-slate-900">
            Tournament Notifications
          </h4>
          <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-semibold">
            Latest Updates
          </span>
        </div>

        {coachTournamentData.notifications.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-4 text-gray-600 text-sm">
            No tournament notifications for your assigned eligible students.
          </div>
        ) : (
          <div className="space-y-4">
            {coachTournamentData.notifications.map((note) => (
              <div
                key={note._id}
                className="bg-white border border-blue-100 rounded-[22px] p-4 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div>
                    <h5 className="text-lg font-bold text-slate-900">
                      {note.title}
                    </h5>
                    <p className="text-sm text-slate-600 mt-1">{note.message}</p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold w-fit ${
                      note.status === "Open" || note.status === "Upcoming"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {note.status}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <p className="text-xs text-slate-500">Date</p>
                    <p className="text-sm font-medium text-slate-800">
                      {note.startDate} to {note.endDate}
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <p className="text-xs text-slate-500">Eligible Students</p>
                    <p className="text-sm font-medium text-slate-800">
                      {note.eligibleStudents?.length || 0}
                    </p>
                  </div>
                </div>

                {note.eligibleStudents?.length > 0 && (
                  <div className="mt-4">
                    <p className="font-semibold text-slate-900 mb-3 text-sm">
                      Eligible Assigned Students
                    </p>

                    <div className="grid gap-3">
                      {note.eligibleStudents.map((student, index) => (
                        <div
                          key={index}
                          className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {student.fullName}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              ID: {student.playerId} • Category: {student.ageCategory}
                            </p>
                          </div>

                          <div className="w-10 h-10 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center font-bold border border-green-200 flex-shrink-0">
                            {student.fullName?.charAt(0)?.toUpperCase() || "P"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-[24px] p-4 md:p-5 shadow-sm">
        <h4 className="text-xl font-bold text-slate-900 mb-4">
          Eligible Students Profiles
        </h4>

        {coachTournamentData.eligibleAssignedPlayers.length === 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-600 text-sm">
            No eligible assigned students found.
          </div>
        ) : (
          <div className="grid gap-4">
            {coachTournamentData.eligibleAssignedPlayers.map((player) => (
              <div
                key={player._id}
                className="bg-slate-50 border border-slate-200 rounded-[22px] p-4"
              >
                <div className="flex items-center gap-4">
                  {renderPlayerPhoto(player, "w-14 h-14")}

                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 text-lg">
                      {player.fullName}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-slate-600">
                      <span>ID: {player.playerId}</span>
                      <span>Category: {player.ageCategory}</span>
                      <span>Parent: {player.parentName || "-"}</span>
                    </div>
                  </div>

                  <div className="hidden md:block bg-green-50 border border-green-200 rounded-xl px-3 py-2 text-xs font-semibold text-green-700">
                    Eligible
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-[24px] p-4 md:p-5 shadow-sm">
        <h4 className="text-xl font-bold text-slate-900 mb-4">
          My Player Tournaments
        </h4>

        {coachTournamentData.tournaments.length === 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-600 text-sm">
            No tournaments available for your assigned players.
          </div>
        ) : (
          <div className="grid gap-4">
            {coachTournamentData.tournaments.map((item) => (
              <div
                key={item._id}
                className="bg-slate-50 border border-slate-200 rounded-[22px] p-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div>
                    <h5 className="text-lg font-bold text-slate-900">
                      {item.tournamentName}
                    </h5>
                    <p className="text-sm text-slate-600 mt-2">
                      {item.description || "No description available."}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold w-fit ${
                      item.status === "Open" || item.status === "Upcoming"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 mt-4">
                  <div className="bg-white border border-slate-200 rounded-xl px-3 py-2">
                    <p className="text-xs text-slate-500">Location</p>
                    <p className="text-sm font-medium text-slate-800">
                      {item.location}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl px-3 py-2">
                    <p className="text-xs text-slate-500">Date</p>
                    <p className="text-sm font-medium text-slate-800">
                      {item.startDate} to {item.endDate}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl px-3 py-2">
                    <p className="text-xs text-slate-500">Category</p>
                    <p className="text-sm font-medium text-slate-800">
                      {item.category}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

    if (activeTab === "profile") {
      return (
        <div>
          <h3 className="text-2xl font-bold mb-4">My Profile</h3>
          {coachInfo ? (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white border rounded-2xl p-4">
                <p className="text-gray-500 text-sm">Coach Name</p>
                <h4 className="text-xl font-bold mt-1">
                  {coachInfo.fullName || "-"}
                </h4>
              </div>

              <div className="bg-white border rounded-2xl p-4">
                <p className="text-gray-500 text-sm">Email</p>
                <h4 className="text-xl font-bold mt-1 break-words">
                  {coachInfo.email || "-"}
                </h4>
              </div>

              <div className="bg-white border rounded-2xl p-4">
                <p className="text-gray-500 text-sm">Coach Role</p>
                <h4 className="text-xl font-bold mt-1">
                  {coachInfo.coachRole || "-"}
                </h4>
              </div>

              <div className="bg-white border rounded-2xl p-4">
                <p className="text-gray-500 text-sm">Training Time</p>
                <h4 className="text-xl font-bold mt-1">
                  {coachInfo.time || "-"}
                </h4>
              </div>
            </div>
          ) : (
            <div className="bg-red-50 border rounded-xl p-4 text-red-600">
              Coach details not found.
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "attendance") {
      return (
        <div className="space-y-6">
          <h3 className="text-2xl font-bold mb-4">Attendance Details</h3>

         <div className="grid md:grid-cols-3 gap-3">
  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
    <p className="text-gray-600 text-sm font-medium">Assigned Players</p>
    <h4 className="text-2xl font-bold text-green-700 mt-1">
      {assignedPlayers.length}
    </h4>
  </div>

  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
    <p className="text-gray-600 text-sm font-medium">Average Attendance</p>
    <h4 className="text-2xl font-bold text-blue-700 mt-1">
      {averageAttendance}%
    </h4>
  </div>

  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
    <p className="text-gray-600 text-sm font-medium">This Month</p>
    <h4 className="text-2xl font-bold text-purple-700 mt-1">
      {new Date()
        .toLocaleDateString("en-US", { month: "short" })
        .toUpperCase()}
    </h4>
  </div>
</div>

          <div className="bg-white border border-gray-200 rounded-[26px] p-4 md:p-5 shadow-sm">
           <div className="mb-4">
  <h4 className="text-lg md:text-xl font-bold text-slate-900">
    Everyday Attendance
  </h4>
</div>

            <div className="max-w-md rounded-[22px] border border-gray-200 bg-white shadow-sm p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl border-2 border-indigo-500 text-indigo-600 flex flex-col items-center justify-center font-bold">
                  <span className="text-[10px]">🗓️</span>
                  <span className="text-base leading-none">
                    {new Date()
                      .toLocaleDateString("en-US", { month: "short" })
                      .toUpperCase()}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-lg text-slate-900">
                    <span className="font-semibold">
                      {monthlyAttendanceStats.present}
                    </span>{" "}
                    Present Days
                  </p>
                  <p className="text-lg text-slate-900">
                    <span className="font-semibold">
                      {monthlyAttendanceStats.total}
                    </span>{" "}
                    Working Days
                  </p>
                </div>
              </div>

              <div className="text-4xl font-bold text-blue-800 min-w-[72px] text-right">
                {monthlyAttendanceStats.percentage}%
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-[26px] p-4 md:p-5 shadow-sm">
           <div className="mb-4">
  <h4 className="text-lg md:text-xl font-bold text-slate-900">
    Monthly Attendance
  </h4>
</div> <div className="overflow-x-auto">
              <table className="min-w-full min-w-[850px]">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className="py-3 px-4 text-blue-900 font-bold">Player</th>
                    <th className="py-3 px-4 text-blue-900 font-bold">Date</th>
                    <th className="py-3 px-4 text-blue-900 font-bold">Session</th>
                    <th className="py-3 px-4 text-blue-900 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceTableRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        className="py-4 px-4 text-center text-gray-500"
                      >
                        No attendance records found.
                      </td>
                    </tr>
                  ) : (
                    attendanceTableRecords.map((record) => (
                      <tr key={record.id} className="border-b border-gray-200">
                        <td className="py-3 px-4">{record.playerName}</td>
                        <td className="py-3 px-4">{record.date}</td>
                        <td className="py-3 px-4">{record.session}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              record.status === "Present"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {assignedPlayers.length === 0 ? (
            <div className="bg-gray-50 border rounded-xl p-4 text-gray-600">
              No players assigned yet.
            </div>
          ) : (
            <div className="space-y-4">
              {assignedPlayers.map((player) => (
                <div key={player._id} className="bg-white border rounded-2xl p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {renderPlayerPhoto(player)}
                      <div>
                        <p className="font-semibold text-gray-900">
                          {player.fullName}
                        </p>
                        <p className="text-gray-600 text-sm mt-1">
                          ID: {player.playerId} • Role: {player.playerRole} •
                          Category: {player.ageCategory}
                        </p>
                        <p className="text-gray-600 text-sm mt-1">
                          Present: {player.attendance?.present || 0} • Absent:{" "}
                          {player.attendance?.absent || 0} • Total:{" "}
                          {player.attendance?.total || 0} •{" "}
                          {player.attendance?.percentage || 0}%
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() =>
                          markPlayerAttendance(player.playerId, "Present")
                        }
                        disabled={markingId === `${player.playerId}-Present`}
                        className="bg-green-600 hover:bg-green-500 text-white px-4 py-2.5 rounded-xl font-medium disabled:opacity-60"
                      >
                        Present
                      </button>

                      <button
                        onClick={() =>
                          markPlayerAttendance(player.playerId, "Absent")
                        }
                        disabled={markingId === `${player.playerId}-Absent`}
                        className="bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 rounded-xl font-medium disabled:opacity-60"
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "performance") {
  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Player Performance</h3>
          <p className="text-sm text-slate-500 mt-1">
            Click a player name to open and update the performance form.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2">
          <p className="text-xs text-slate-500">Assigned Players</p>
          <p className="text-sm font-semibold text-blue-700">
            {assignedPlayers.length}
          </p>
        </div>
      </div>

      {assignedPlayers.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-600">
          No assigned players available.
        </div>
      ) : (
        <div className="space-y-4">
          {assignedPlayers.map((player) => (
            <div
              key={player._id}
              className="bg-white border border-gray-200 rounded-[24px] px-4 py-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {renderPlayerPhoto(player, "w-14 h-14")}

                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openPerformancePopup(player)}
                      className="text-left"
                    >
                      <p className="font-bold text-slate-900 text-xl hover:text-green-700 transition-colors truncate">
                        {player.fullName}
                      </p>
                    </button>

                    <p className="text-sm text-slate-500 mt-1">
                      Performance details and remarks
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openPerformancePopup(player)}
                  className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap"
                >
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showPerformancePopup && selectedPerformancePlayer && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4 py-6"
          onClick={closePerformancePopup}
        >
          <div
            className="bg-white w-full max-w-5xl rounded-[28px] shadow-2xl border border-gray-200 overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-4">
                {renderPlayerPhoto(selectedPerformancePlayer, "w-14 h-14")}
                <div>
                  <h4 className="text-xl font-bold text-slate-900">
                    {selectedPerformancePlayer.fullName}
                  </h4>
                  <p className="text-sm text-slate-500">
                    Role: {selectedPerformancePlayer.playerRole || "-"} • Category:{" "}
                    {selectedPerformancePlayer.ageCategory || "-"} • Attendance:{" "}
                    {selectedPerformancePlayer.attendance?.percentage || 0}%
                  </p>
                </div>
              </div>

              <button
                onClick={closePerformancePopup}
                className="text-gray-500 hover:text-red-600 text-3xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="bg-white border border-gray-200 rounded-2xl p-4">
                <p className="font-medium text-slate-900 mb-2">Batting</p>
                <div className="grid md:grid-cols-2 gap-3">
                  <select
                    value={selectedPerformancePlayer.performance?.batting?.status || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status: e.target.value,
                          remarks:
                            selectedPerformancePlayer.performance?.batting?.remarks || "",
                        },
                        bowling: {
                          status:
                            selectedPerformancePlayer.performance?.bowling?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.bowling?.remarks || "",
                        },
                        fielding: {
                          status:
                            selectedPerformancePlayer.performance?.fielding?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.fielding?.remarks || "",
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                  >
                    <option value="">Select batting status</option>
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={selectedPerformancePlayer.performance?.batting?.remarks || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status:
                            selectedPerformancePlayer.performance?.batting?.status || "",
                          remarks: e.target.value,
                        },
                        bowling: {
                          status:
                            selectedPerformancePlayer.performance?.bowling?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.bowling?.remarks || "",
                        },
                        fielding: {
                          status:
                            selectedPerformancePlayer.performance?.fielding?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.fielding?.remarks || "",
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                    placeholder="Batting remarks"
                  />
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-4">
                <p className="font-medium text-slate-900 mb-2">Bowling</p>
                <div className="grid md:grid-cols-2 gap-3">
                  <select
                    value={selectedPerformancePlayer.performance?.bowling?.status || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status:
                            selectedPerformancePlayer.performance?.batting?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.batting?.remarks || "",
                        },
                        bowling: {
                          status: e.target.value,
                          remarks:
                            selectedPerformancePlayer.performance?.bowling?.remarks || "",
                        },
                        fielding: {
                          status:
                            selectedPerformancePlayer.performance?.fielding?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.fielding?.remarks || "",
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                  >
                    <option value="">Select bowling status</option>
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={selectedPerformancePlayer.performance?.bowling?.remarks || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status:
                            selectedPerformancePlayer.performance?.batting?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.batting?.remarks || "",
                        },
                        bowling: {
                          status:
                            selectedPerformancePlayer.performance?.bowling?.status || "",
                          remarks: e.target.value,
                        },
                        fielding: {
                          status:
                            selectedPerformancePlayer.performance?.fielding?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.fielding?.remarks || "",
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                    placeholder="Bowling remarks"
                  />
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-4">
                <p className="font-medium text-slate-900 mb-2">Fielding</p>
                <div className="grid md:grid-cols-2 gap-3">
                  <select
                    value={selectedPerformancePlayer.performance?.fielding?.status || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status:
                            selectedPerformancePlayer.performance?.batting?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.batting?.remarks || "",
                        },
                        bowling: {
                          status:
                            selectedPerformancePlayer.performance?.bowling?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.bowling?.remarks || "",
                        },
                        fielding: {
                          status: e.target.value,
                          remarks:
                            selectedPerformancePlayer.performance?.fielding?.remarks || "",
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                  >
                    <option value="">Select fielding status</option>
                    {statusOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={selectedPerformancePlayer.performance?.fielding?.remarks || ""}
                    onChange={(e) =>
                      updatePerformance(selectedPerformancePlayer._id, {
                        batting: {
                          status:
                            selectedPerformancePlayer.performance?.batting?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.batting?.remarks || "",
                        },
                        bowling: {
                          status:
                            selectedPerformancePlayer.performance?.bowling?.status || "",
                          remarks:
                            selectedPerformancePlayer.performance?.bowling?.remarks || "",
                        },
                        fielding: {
                          status:
                            selectedPerformancePlayer.performance?.fielding?.status || "",
                          remarks: e.target.value,
                        },
                        overallRemark:
                          selectedPerformancePlayer.performance?.overallRemark || "",
                      })
                    }
                    className="border rounded-xl px-3 py-2.5"
                    placeholder="Fielding remarks"
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                <p className="font-medium text-slate-900 mb-2">Overall Remark</p>
                <textarea
                  value={selectedPerformancePlayer.performance?.overallRemark || ""}
                  onChange={(e) =>
                    updatePerformance(selectedPerformancePlayer._id, {
                      batting: {
                        status:
                          selectedPerformancePlayer.performance?.batting?.status || "",
                        remarks:
                          selectedPerformancePlayer.performance?.batting?.remarks || "",
                      },
                      bowling: {
                        status:
                          selectedPerformancePlayer.performance?.bowling?.status || "",
                        remarks:
                          selectedPerformancePlayer.performance?.bowling?.remarks || "",
                      },
                      fielding: {
                        status:
                          selectedPerformancePlayer.performance?.fielding?.status || "",
                        remarks:
                          selectedPerformancePlayer.performance?.fielding?.remarks || "",
                      },
                      overallRemark: e.target.value,
                    })
                  }
                  className="w-full border rounded-xl px-3 py-3 min-h-[110px]"
                  placeholder="Overall coach remark"
                />

                <p className="text-xs text-gray-500 mt-3">
                  Last updated:{" "}
                  {selectedPerformancePlayer.performance?.updatedAt
                    ? new Date(
                        selectedPerformancePlayer.performance.updatedAt
                      ).toLocaleString()
                    : "Not updated yet"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
    if (activeTab === "training") {
  const trainingSteps = [
    {
      time: "6:00 AM",
      title: "Warm Up & Fitness",
      note: "Basic stretching, running and body warm-up session.",
      icon: "",
    },
    {
      time: "6:45 AM",
      title: "Skill Session",
      note: "Core batting, bowling and fielding improvement practice.",
      icon: "",
    },
    {
      time: "7:30 AM",
      title: "Practice Drills",
      note: "Focused drill work for match readiness and consistency.",
      icon: "",
    },
    {
      time: "8:15 AM",
      title: "Match Simulation",
      note: "Real-game scenario practice with team coordination.",
      icon: "",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Training Plan</h3>
          <p className="text-sm text-slate-500 mt-1">
            Daily coaching schedule in a simple step-by-step format.
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-2xl px-4 py-2">
          <p className="text-xs text-slate-500">Coach Role</p>
          <p className="text-sm font-semibold text-green-700">
            {coachInfo?.coachRole || "Coach"}
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {trainingSteps.map((item, index) => (
          <div
            key={index}
            className="bg-white border border-gray-200 rounded-[22px] p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center text-xl font-bold border border-green-200 shadow-sm flex-shrink-0">
                {item.icon}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-green-700">
                      {item.time}
                    </p>
                    <h4 className="text-lg font-bold text-slate-900 mt-0.5">
                      {item.title}
                    </h4>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 w-fit">
                    Step {index + 1}
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-2 leading-6">
                  {item.note}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl font-semibold">
        Loading coach dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        {/* Fixed Sidebar */}
        <aside className="hidden lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex w-72 bg-slate-950 text-white flex-col shadow-2xl z-10">
          <div className="flex flex-col h-full w-full">
            <div className="px-6 py-7 border-b border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-green-400">Cricket Academy</p>
              <h2 className="text-3xl font-bold mt-3">Coach Panel</h2>
              <p className="text-slate-400 text-sm mt-2 leading-6">Manage player attendance, performance and coaching tasks.</p>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex flex-col gap-2 px-4 py-5">
                {sidebarItems.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key)}
                    className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-medium transition-all duration-200 ${activeTab === item.key ? "bg-green-600 text-white shadow-lg" : "text-slate-200 hover:bg-slate-900"}`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <div className="p-4 border-t border-slate-800">
                <button
                  onClick={handleLogout}
                  className="w-full bg-red-600 hover:bg-red-500 text-white px-5 py-3 rounded-2xl font-semibold"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area, scrollable */}
       <main className="lg:ml-72 flex-1">
  <div className="p-4 md:p-6 lg:p-8">
    <div className="mb-6 rounded-[28px] bg-white border border-gray-200 shadow-sm px-4 py-5">
      <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-2">
        Coach Control Panel
      </p>
      <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
        Coach Dashboard
      </h1>
      <p className="text-gray-600 mt-2 max-w-3xl text-sm leading-6">
        Welcome, {coachInfo?.fullName || userName || "Coach"}.
      </p>
    </div>

            {coachTournamentData.notifications.length > 0 && (
              <div className="mb-6 bg-blue-50 border border-blue-100 rounded-2xl p-4">
                <p className="font-semibold text-blue-900">
                  Tournament Notification
                </p>
                <p className="text-gray-700 mt-1">
                  You have {coachTournamentData.notifications.length} tournament
                  notification(s) for assigned eligible students.
                </p>
              </div>
            )}

           <div className="grid md:grid-cols-4 gap-4 mb-6">
  <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
    <p className="text-gray-500 text-sm">Players Assigned</p>
    <h3 className="text-xl font-bold mt-1">
      {assignedPlayers.length}
    </h3>
  </div>

  <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
    <p className="text-gray-500 text-sm">Present Marks</p>
    <h3 className="text-xl font-bold mt-1">{presentMarks}</h3>
  </div>

  <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-500">
    <p className="text-gray-500 text-sm">Absent Marks</p>
    <h3 className="text-xl font-bold mt-1">{absentMarks}</h3>
  </div>

  <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
    <p className="text-gray-500 text-sm">Coach Role</p>
    <h3 className="text-xl font-bold mt-1">
      {coachInfo?.coachRole || "Coach"}
    </h3>
  </div>
</div>

<div className="bg-white rounded-[30px] border border-gray-200 shadow-sm p-4 md:p-5 min-h-[520px]">
  {renderContent()}
</div> </div>
        </main>
      </div>
    </div>
  );
}

export default CoachDashboard;