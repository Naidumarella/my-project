import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";

function AdminDashboard() {
  const navigate = useNavigate();

  const [coachList, setCoachList] = useState([]);
  const [players, setPlayers] = useState([]);
  const [parents, setParents] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [search, setSearch] = useState("");
  const [parentSearch, setParentSearch] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedCoaches, setSelectedCoaches] = useState([]);

  const [showAddCoach, setShowAddCoach] = useState(false);
  const [coachError, setCoachError] = useState("");
  const [newCoach, setNewCoach] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    time: "",
  });

  const [showCoachProfile, setShowCoachProfile] = useState(false);
  const [selectedCoachProfile, setSelectedCoachProfile] = useState(null);

  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [playerError, setPlayerError] = useState("");
  const [newPlayer, setNewPlayer] = useState({
  fullName: "",
  email: "",
  phone: "",
  password: "",
  playerId: "",
  age: "",
  ageCategory: "",
  gender: "",
  profilePhoto: "",
  playerRole: "",
  battingStyle: "",
  bowlingStyle: "",
  parentName: "",
  parentEmail: "",
  parentPhone: "",
  monthlyFee: "",
});
 const [showParentProfile, setShowParentProfile] = useState(false);
const [selectedParentProfile, setSelectedParentProfile] = useState(null);
const [showPlayerProfile, setShowPlayerProfile] = useState(false);
const [selectedPlayerProfile, setSelectedPlayerProfile] = useState(null);
const [parentError, setParentError] = useState("");
const [showAddParent, setShowAddParent] = useState(false);
const [newParent, setNewParent] = useState({

  fullName: "",
  email: "",
  phone: "",
  relation: "Parent",
  childName: "",
  childPlayerId: "",
});

  const [coachAttendance, setCoachAttendance] = useState([]);
  const [playerAttendanceRecords, setPlayerAttendanceRecords] = useState([]);
  const [selectedCoachEmail, setSelectedCoachEmail] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [showCoachPlayers, setShowCoachPlayers] = useState(false);
const [selectedCoachPlayers, setSelectedCoachPlayers] = useState([]);

  const [tournaments, setTournaments] = useState([]);

const today = new Date().toISOString().split("T")[0];

const generatePlayerId = () => {
  let newId = "";
  let exists = true;

  while (exists) {
    const random = Math.floor(1000 + Math.random() * 9000);
    newId = `CA-${random}`;
    exists = players.some((player) => player.playerId === newId);
  }

  return newId;
};

const token = localStorage.getItem("token");
  const handleAdminLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("isAdminLoggedIn");
    localStorage.removeItem("adminData");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    navigate("/login", { replace: true });
  };

  const fetchAllData = useCallback(async () => {
    try {
      const [
        playersRes,
        parentsRes,
        coachesRes,
        coachAttRes,
        playerAttRes,
        tournamentsRes,
      ] = await Promise.all([
        fetch(apiUrl("/api/users/players"), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl("/api/users/parents"), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl("/api/users/coaches"), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl("/api/users/coach-attendance"), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl("/api/users/player-attendance"), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(apiUrl("/api/tournaments")),
      ]);

      const playersData = await playersRes.json();
      const parentsData = await parentsRes.json();
      const coachesData = await coachesRes.json();
      const coachAttendanceData = await coachAttRes.json();
      const playerAttendanceData = await playerAttRes.json();
      const tournamentsData = await tournamentsRes.json();

      if (!playersRes.ok || !parentsRes.ok || !coachesRes.ok) {
        navigate("/login", { replace: true });
        return;
      }

      const formattedCoaches = (Array.isArray(coachesData) ? coachesData : []).map(
        (coach) => ({
          _id: coach._id,
          name: coach.fullName,
          email: coach.email,
          role: coach.coachRole || coach.role,
          time: coach.time || "-",
        })
      );

      setPlayers(Array.isArray(playersData) ? playersData : []);
      setParents(Array.isArray(parentsData) ? parentsData : []);
      setCoachList(formattedCoaches);
      setCoachAttendance(Array.isArray(coachAttendanceData) ? coachAttendanceData : []);
      setPlayerAttendanceRecords(
        Array.isArray(playerAttendanceData) ? playerAttendanceData : []
      );
      setTournaments(Array.isArray(tournamentsData) ? tournamentsData : []);

      if (playersData?.[0]?.playerId) setSelectedPlayerId(playersData[0].playerId);
      if (formattedCoaches?.[0]?.email) setSelectedCoachEmail(formattedCoaches[0].email);
    } catch (error) {
      console.log(error);
    }
  }, [navigate, token]);

  useEffect(() => {
    const isAdminLoggedIn = localStorage.getItem("isAdminLoggedIn") === "true";
    const userRole = localStorage.getItem("userRole");
    const adminData = JSON.parse(localStorage.getItem("adminData") || "null");

    if (!token || !isAdminLoggedIn || userRole !== "admin" || adminData?.role !== "admin") {
      navigate("/login", { replace: true });
      return;
    }

    queueMicrotask(() => {
      void fetchAllData();
    });
  }, [fetchAllData, navigate, token]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter((player) => {
      return (
        player.fullName?.toLowerCase().includes(q) ||
        player.playerId?.toLowerCase().includes(q) ||
        player.playerRole?.toLowerCase().includes(q) ||
        player.ageCategory?.toLowerCase().includes(q) ||
        player.parentName?.toLowerCase().includes(q)
      );
    });
  }, [players, search]);

  const filteredParents = useMemo(() => {
    const q = parentSearch.trim().toLowerCase();
    if (!q) return parents;
    return parents.filter((parent) => {
      return (
        parent.fullName?.toLowerCase().includes(q) ||
        parent.email?.toLowerCase().includes(q) ||
        parent.phone?.toLowerCase().includes(q) ||
        parent.childName?.toLowerCase().includes(q) ||
        parent.childPlayerId?.toLowerCase().includes(q)
      );
    });
  }, [parents, parentSearch]);

  const coachSummary = useMemo(() => {
    return coachList.map((coach) => ({
      ...coach,
      count: players.filter((player) =>
        player.assignedCoaches?.includes(coach.email)
      ).length,
    }));
  }, [players, coachList]);

  const totalFeesCollected = useMemo(() => {
    return players.reduce((sum, player) => sum + Number(player.fee?.paidAmount || 0), 0);
  }, [players]);

  const totalPendingFees = useMemo(() => {
    return players.reduce((sum, player) => sum + Number(player.fee?.dueAmount || 0), 0);
  }, [players]);

  const totalUpcomingTournaments = useMemo(() => {
    return tournaments.filter((item) => item.status === "Upcoming").length;
  }, [tournaments]);

  const totalOpenOrActiveTournaments = useMemo(() => {
    return tournaments.filter((item) =>
      ["Open", "Active"].includes(item.status)
    ).length;
  }, [tournaments]);

  const stats = [
    { title: "Total Players", value: players.length, color: "from-emerald-500 to-green-600", bg: "bg-emerald-50", icon: "🏏" },
    { title: "Total Parents", value: parents.length, color: "from-violet-500 to-purple-600", bg: "bg-violet-50", icon: "👨‍👩‍👦" },
    { title: "Total Coaches", value: coachList.length, color: "from-blue-500 to-indigo-600", bg: "bg-blue-50", icon: "🧑‍🏫" },
    { title: "Paid Fees", value: `₹${totalFeesCollected}`, color: "from-amber-400 to-orange-500", bg: "bg-amber-50", icon: "🏆" },
    { title: "Pending Fees", value: `₹${totalPendingFees}`, color: "from-rose-500 to-red-600", bg: "bg-rose-50", icon: "💰" },
  ];

  const sidebarItems = [
    { key: "dashboard", label: "Dashboard", icon: "" },
    { key: "players", label: "Players", icon: "" },
    { key: "parents", label: "Parents ", icon: "" },
    { key: "coaches", label: "Coaches ", icon: "" },
    { key: "playerAttendance", label: "Player Attendance", icon: "" },
    { key: "coachAttendance", label: "Coach Attendance", icon: "" },
    { key: "fees", label: "Fee Payment", icon: "" },
    { key: "tournaments", label: "Tournaments", icon: "" },
  ];

  const renderPlayerPhoto = (player, size = "w-14 h-14") =>{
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
      <div className={`${size} rounded-2xl bg-green-100 text-green-700 flex items-center justify-center font-bold border border-green-200 shadow-sm`}>
        {player?.fullName?.charAt(0)?.toUpperCase() || "P"}
      </div>
    );
  };

  const renderParentPhoto = (parent, size = "w-16 h-16") => {
    if (parent?.profilePhoto) {
      return (
        <img
          src={parent.profilePhoto}
          alt={parent.fullName || "Parent"}
          className={`${size} rounded-2xl object-cover border border-gray-200 shadow-sm`}
        />
      );
    }
    return (
      <div className={`${size} rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center font-bold border border-violet-200 shadow-sm`}>
        {parent?.fullName?.charAt(0)?.toUpperCase() || "P"}
      </div>
    );
  };

  const normalizeRoleText = (value = "") =>
    value.toString().trim().toLowerCase().replace(/\s+/g, " ");

  const getRecommendedCoachEmails = (playerRole = "", coaches = []) => {
    const normalizedRole = normalizeRoleText(playerRole);

    if (
      normalizedRole.includes("all rounder") ||
      normalizedRole.includes("allrounder")
    ) {
      const battingCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("bat")
      );

      const bowlingCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("bowl")
      );

      const result = [];
      if (battingCoach) result.push(battingCoach.email);
      if (bowlingCoach && !result.includes(bowlingCoach.email)) {
        result.push(bowlingCoach.email);
      }

      return result;
    }

    if (normalizedRole.includes("batsman")) {
      const battingCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("bat")
      );
      return battingCoach ? [battingCoach.email] : [];
    }

    if (normalizedRole.includes("bowler")) {
      const bowlingCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("bowl")
      );
      return bowlingCoach ? [bowlingCoach.email] : [];
    }

    if (
      normalizedRole.includes("wicket") ||
      normalizedRole.includes("keeper")
    ) {
      const wicketCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("wicket")
      );

      if (wicketCoach) return [wicketCoach.email];

      const battingCoach = coaches.find((coach) =>
        normalizeRoleText(coach.role).includes("bat")
      );

      return battingCoach ? [battingCoach.email] : [];
    }

    return [];
  };
 const openPlayerProfileModal = (player) => {
  setSelectedPlayerProfile(player);
  setShowPlayerProfile(true);
};

const closePlayerProfileModal = () => {
  setShowPlayerProfile(false);
  setSelectedPlayerProfile(null);
};
  const openAssignPanel = (player) => {
    setSelectedPlayer(player);

    const existingAssigned = Array.isArray(player.assignedCoaches)
      ? player.assignedCoaches
      : [];

    if (existingAssigned.length > 0) {
      setSelectedCoaches(existingAssigned);
      return;
    }

    const recommended = getRecommendedCoachEmails(player.playerRole, coachList);
    setSelectedCoaches(recommended);
  };

  const closeAssignPanel = () => {
    setSelectedPlayer(null);
    setSelectedCoaches([]);
  };

  const toggleCoach = (coachEmail) => {
    setSelectedCoaches((prev) =>
      prev.includes(coachEmail)
        ? prev.filter((email) => email !== coachEmail)
        : [...prev, coachEmail]
    );
  };

  const saveCoachAssignment = async () => {
    if (!selectedPlayer) return;

    const normalizedRole = normalizeRoleText(selectedPlayer.playerRole);

    if (
      (normalizedRole.includes("all rounder") ||
        normalizedRole.includes("allrounder")) &&
      selectedCoaches.length < 2
    ) {
      alert("All Rounder ki minimum 2 coaches assign cheyyali (Batting + Bowling).");
      return;
    }

    try {
      const res = await fetch(
        apiUrl(`/api/users/admin/assign-coaches/${selectedPlayer.playerId}`),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ coachEmails: selectedCoaches }),
        }
      );

      if (!res.ok) {
        alert("Assignment failed");
        return;
      }

      await fetchAllData();
      closeAssignPanel();
    } catch (error) {
      console.log(error);
    }
  };

  const blockPlayer = async (userId) => {
  const ok = window.confirm("Block this player?");
  if (!ok) return;

  try {
    const res = await fetch(apiUrl(`/api/users/block/${userId}`), {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Block failed");
      return;
    }

    alert("Player blocked successfully");
    await fetchAllData();
  } catch (error) {
    console.log(error);
  }
};
  const addPlayer = async () => {
    setPlayerError("");

    const fullName = newPlayer.fullName.trim();
    const playerId = newPlayer.playerId.trim().toUpperCase();
    const playerRole = newPlayer.playerRole.trim();
    const ageCategory = newPlayer.ageCategory.trim();
    const parentName = newPlayer.parentName.trim();

    if (!fullName || !playerId || !playerRole || !ageCategory || !parentName) {
      setPlayerError("Fill the requiered players.");
      return;
    }

    const normalizedRole = normalizeRoleText(playerRole);
    const validRoles = [
      "batsman",
      "bowler",
      "wicket keeper",
      "wicketkeeper",
      "all rounder",
      "allrounder",
    ];

    if (!validRoles.includes(normalizedRole)) {
      setPlayerError("Valid player role select cheyyali.");
      return;
    }

    try {
      const res = await fetch(apiUrl("/api/users/admin/player"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newPlayer),
      });

      const data = await res.json();

      if (!res.ok) {
        setPlayerError(data.message || "Failed to add player");
        return;
      }

      setNewPlayer({
        fullName: "",
        playerId: "",
        playerRole: "",
        ageCategory: "",
        parentName: "",
        parentEmail: "",
        parentPhone: "",
        monthlyFee: "",
      });
      setShowAddPlayer(false);
      await fetchAllData();
    } catch {
      setPlayerError("Server error");
    }
  };

  const addCoach = async () => {
    setCoachError("");
    try {
      const res = await fetch(apiUrl("/api/users/admin/coach"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newCoach),
      });

      const data = await res.json();

      if (!res.ok) {
        setCoachError(data.message || "Failed to add coach");
        return;
      }

      setNewCoach({ name: "", email: "", password: "", role: "", time: "" });
      setShowAddCoach(false);
      await fetchAllData();
    } catch {
      setCoachError("Server error");
    }
  };

  const openCoachPlayersModal = (coach) => {
  const assignedPlayers = players.filter((player) =>
    player.assignedCoaches?.includes(coach.email)
  );

  setSelectedCoachPlayers(assignedPlayers);
  setSelectedCoachEmail(coach.email);
  setShowCoachPlayers(true);
};

const closeCoachPlayersModal = () => {
  setShowCoachPlayers(false);
  setSelectedCoachPlayers([]);
  setSelectedCoachEmail("");
};
const handleParentEmailChange = (value) => {
  const email = value.toLowerCase().trim();

  const linkedPlayer = players.find(
    (player) => player.parentEmail?.toLowerCase().trim() === email
  );

  if (linkedPlayer) {
    setNewParent((prev) => ({
      ...prev,
      email: value,
      fullName: prev.fullName || linkedPlayer.parentName || "",
      phone: linkedPlayer.parentPhone || prev.phone || "",
      relation: prev.relation || "Parent",
      childName: linkedPlayer.fullName || "",
      childPlayerId: linkedPlayer.playerId || "",
    }));
  } else {
    setNewParent((prev) => ({
      ...prev,
      email: value,
    }));
  }
};

  const deleteCoach = async (userId) => {
    const ok = window.confirm("Delete this coach?");
    if (!ok) return;

    try {
      const res = await fetch(apiUrl(`/api/users/${userId}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        alert("Delete failed");
        return;
      }

      await fetchAllData();
    } catch (error) {
      console.log(error);
    }
  };
  const blockParent = async (userId) => {
  const ok = window.confirm("Block this parent?");
  if (!ok) return;

  try {
    const res = await fetch(apiUrl(`/api/users/block/${userId}`), {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Block failed");
      return;
    }

    alert("Parent blocked successfully ");
    await fetchAllData();
  } catch (error) {
    console.log(error);
  }
};

  const addParent = async () => {
  setParentError("");

  const fullName = newParent.fullName.trim();
  const email = newParent.email.trim();
  const phone = newParent.phone.trim();
  const relation = newParent.relation.trim();
  const childName = newParent.childName.trim();
  const childPlayerId = newParent.childPlayerId.trim().toUpperCase();

  if (!fullName || !email || !phone || !relation || !childName || !childPlayerId) {
    setParentError("FillRequired parent fields .");
    return;
  }

  try {
    const res = await fetch(apiUrl("/api/users/admin/parent"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...newParent,
        childPlayerId,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setParentError(data.message || "Failed to add parent");
      return;
    }

    setNewParent({
      fullName: "",
      email: "",
      phone: "",
      relation: "",
      childName: "",
      childPlayerId: "",
    });
    setShowAddParent(false);
    await fetchAllData();
  } catch {
    setParentError("Server error");
  }
};

  const updateFee = async (playerId, currentFee) => {
    const amountInput = prompt("Enter total monthly fee amount", currentFee?.monthlyFee || 2500);
    if (amountInput === null) return;

    const paidInput = prompt("Enter paid amount", currentFee?.paidAmount || 0);
    if (paidInput === null) return;

    const monthInput = prompt("Enter month", currentFee?.month || "March");
    if (monthInput === null) return;

    try {
      const res = await fetch(apiUrl(`/api/users/admin/fee/${playerId}`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
     body: JSON.stringify({
  amount: Number(amountInput),
  paidAmount: Number(paidInput),
  month: monthInput,
  date: new Date().toISOString(),   // 👈 idi unda?
}),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Fee update failed");
        return;
      }

      alert("Fee Updated ");
      await fetchAllData();
    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  const sendReminder = async (playerId) => {
    try {
      const res = await fetch(apiUrl(`/api/users/admin/fee-reminder/${playerId}`), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Reminder failed");
        return;
      }

      alert("Reminder sent to parent ");
    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  const markCoachAttendance = async (coachEmail, status) => {
    try {
      const res = await fetch(apiUrl("/api/users/admin/coach-attendance"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          coachEmail,
          date: today,
          status,
          session: "Morning",
        }),
      });

      if (!res.ok) {
        alert("Attendance update failed");
        return;
      }

      await fetchAllData();
    } catch (error) {
      console.log(error);
    }
  };

  const monthShort = (dateStr) =>
    new Date(dateStr).toLocaleString("en-US", { month: "short" }).toUpperCase();

  const monthLong = (dateStr) =>
    new Date(dateStr).toLocaleString("en-US", { month: "long", year: "numeric" });

  const getParentChild = (parent) => {
    return players.find(
      (player) =>
        player.playerId === parent.childPlayerId ||
        player.parentEmail === parent.email ||
        player.parentPhone === parent.phone
    );
  };
  const openParentProfileModal = (parent) => {
  const linkedChild = getParentChild(parent);

  setSelectedParentProfile({
    ...parent,
    linkedChild,
  });
  setShowParentProfile(true);
};

  const openCoachProfileModal = (coach) => {
    setSelectedCoachProfile(coach);
    setShowCoachProfile(true);
  };

  const closeCoachProfileModal = () => {
    setShowCoachProfile(false);
    setSelectedCoachProfile(null);
  };

const closeParentProfileModal = () => {
  setShowParentProfile(false);
  setSelectedParentProfile(null);
};

  const renderDashboardTab = () => (
    <div className="space-y-1.5">
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 md:p-4 mt-8 h-[32rem]">
        <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">Recent Activities</h3>
        <div className="space-y-2">
          <div className="flex gap-2.5 items-start bg-green-50 border border-green-100 rounded-lg p-2">
            <span className="text-lg"></span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Player Registrations</p>
              <p className="text-gray-600 text-sm mt-0.5">Total registered players: {players.length}</p>
            </div>
          </div>
          <div className="flex gap-2.5 items-start bg-violet-50 border border-violet-100 rounded-lg p-2">
            <span className="text-lg"></span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Parent Records</p>
              <p className="text-gray-600 text-sm mt-0.5">Total registered parents: {parents.length}</p>
            </div>
          </div>
          <div className="flex gap-2.5 items-start bg-blue-50 border border-blue-100 rounded-lg p-2">
            <span className="text-lg"></span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Coach Records</p>
              <p className="text-gray-600 text-sm mt-0.5">Total active coaches: {coachList.length}</p>
            </div>
          </div>
          <div className="flex gap-2.5 items-start bg-yellow-50 border border-yellow-100 rounded-lg p-2">
            <span className="text-lg"></span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Fee Collection</p>
              <p className="text-gray-600 text-sm mt-0.5">Collected: ₹{totalFeesCollected} • Pending: ₹{totalPendingFees}</p>
            </div>
          </div>
          <div className="flex gap-2.5 items-start bg-orange-50 border border-orange-100 rounded-lg p-2">
            <span className="text-lg"></span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Tournament Updates</p>
              <p className="text-gray-600 text-sm mt-0.5">
                Total: {tournaments.length} • Upcoming: {totalUpcomingTournaments} • Open/Active: {totalOpenOrActiveTournaments}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPlayersTab = () => (
  <div>
    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
      <h3 className="text-lg md:text-xl font-bold text-slate-900">Players</h3>
      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
        <input
          type="text"
          placeholder="Search by name, ID, role, parent..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-xl px-3 py-2 w-full xl:w-[330px] outline-none focus:border-green-600 text-sm"
        />
        <button
          onClick={() => {
            setPlayerError("");
            setNewPlayer((prev) => ({
              ...prev,
              playerId: generatePlayerId(),
            }));
            setShowAddPlayer(true);
          }}
          className="bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold whitespace-nowrap text-sm transition-colors"
        >
          Add Player
        </button>
      </div>
    </div>

    {filteredPlayers.length === 0 ? (
      <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-[20px] p-8 text-center">
        <div className="text-4xl mb-3">🏏</div>
        <p className="font-semibold text-slate-900 text-lg mb-2">
          No players found
        </p>
        <p className="text-gray-600 text-sm">
          Try adjusting your search criteria or add a new player.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {filteredPlayers.map((player) => (
          <div
            key={player._id}
            className="bg-white border border-gray-200 rounded-[16px] p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              {/* Profile Image */}
              <div className="flex-shrink-0">
                {renderPlayerPhoto(player, "w-12 h-12")}
              </div>

              {/* Player Info */}
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-slate-900 text-sm md:text-base truncate">
                  {player.fullName}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {player.playerRole || "Player"}
                  </span>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {player.ageCategory || "U/A"}
                  </span>
                  <span className="text-xs text-gray-500">
                    ID: {player.playerId}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => openAssignPanel(player)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Edit Coach
                </button>
                <button
                  onClick={() => openPlayerProfileModal(player)}
                  className="bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Player Account
                </button>
                <button
                  onClick={() => blockPlayer(player._id)}
                  className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Block
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

    {showAddPlayer && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-3xl rounded-[24px] shadow-2xl p-4 md:p-5 relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={() => setShowAddPlayer(false)}

            className="absolute top-4 right-5 text-2xl text-gray-500 hover:text-black"
          >
            ×
          </button>
          <h3 className="text-2xl font-bold text-slate-900 mb-5">Add New Player</h3>

          <div className="grid md:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Full Name"
              value={newPlayer.fullName}
              onChange={(e) => setNewPlayer({ ...newPlayer, fullName: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="email"
              placeholder="Email"
              value={newPlayer.email}
              onChange={(e) => setNewPlayer({ ...newPlayer, email: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="text"
              placeholder="Phone Number"
              value={newPlayer.phone}
              onChange={(e) => setNewPlayer({ ...newPlayer, phone: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="password"
              placeholder="Password"
              value={newPlayer.password}
              onChange={(e) => setNewPlayer({ ...newPlayer, password: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="text"
              placeholder="Player ID"
              value={newPlayer.playerId}
              readOnly
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600 bg-gray-50 cursor-not-allowed"
            />

            <input
              type="number"
              placeholder="Age"
              value={newPlayer.age}
              onChange={(e) => setNewPlayer({ ...newPlayer, age: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="text"
              placeholder="Age Category"
              value={newPlayer.ageCategory}
              onChange={(e) => setNewPlayer({ ...newPlayer, ageCategory: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <select
              value={newPlayer.gender}
              onChange={(e) => setNewPlayer({ ...newPlayer, gender: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600 bg-white"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={newPlayer.playerRole}
              onChange={(e) => setNewPlayer({ ...newPlayer, playerRole: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600 bg-white"
            >
              <option value="">Select Role</option>
              <option value="Batsman">Batsman</option>
              <option value="Bowler">Bowler</option>
              <option value="Wicket Keeper">Wicket Keeper</option>
              <option value="All Rounder">All Rounder</option>
            </select>

            <input
              type="text"
              placeholder="Parent Name"
              value={newPlayer.parentName}
              onChange={(e) => setNewPlayer({ ...newPlayer, parentName: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="email"
              placeholder="Parent Email"
              value={newPlayer.parentEmail}
              onChange={(e) => setNewPlayer({ ...newPlayer, parentEmail: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="text"
              placeholder="Parent Phone"
              value={newPlayer.parentPhone}
              onChange={(e) => setNewPlayer({ ...newPlayer, parentPhone: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />

            <input
              type="number"
              placeholder="Monthly Fee"
              value={newPlayer.monthlyFee}
              onChange={(e) => setNewPlayer({ ...newPlayer, monthlyFee: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />
          </div>

          {playerError && <p className="text-red-500 text-sm mt-4">{playerError}</p>}

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <button
              onClick={addPlayer}
              className="flex-1 bg-green-700 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold"
            >
              Save Player
            </button>
            <button
              onClick={() => setShowAddPlayer(false)}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}

    {selectedPlayer && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-2xl rounded-[24px] shadow-2xl p-4 md:p-5 relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={closeAssignPanel}
            className="absolute top-4 right-5 text-2xl text-gray-500 hover:text-black"
          >
            ×
          </button>
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Assign Coaches</h3>
          <p className="text-sm text-gray-500 mb-4">
            All Rounder players ki Batting + Bowling coaches iddaru assign cheyyandi.
          </p>

          <div className="flex items-center gap-3 mb-5">
            {renderPlayerPhoto(selectedPlayer, "w-12 h-12")}
            <p className="text-gray-600">
              Player: <span className="font-semibold">{selectedPlayer.fullName}</span>
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {coachList.map((coach) => {
              const active = selectedCoaches.includes(coach.email);
              return (
                <button
                  key={coach._id}
                  type="button"
                  onClick={() => toggleCoach(coach.email)}
                  className={`border rounded-xl p-3 text-left transition ${
                    active
                      ? "bg-green-700 text-white border-green-700"
                      : "bg-gray-50 hover:border-green-600"
                  }`}
                >
                  <p className="font-semibold">{coach.name}</p>
                  <p className={`text-sm mt-1 ${active ? "text-white/90" : "text-gray-600"}`}>
                    {coach.role}
                  </p>
                  <p className={`text-sm mt-1 ${active ? "text-white/90" : "text-gray-600"}`}>
                    {coach.time}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <button
              onClick={saveCoachAssignment}
              className="flex-1 bg-green-700 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold"
            >
              Save Assignment
            </button>
            <button
              onClick={closeAssignPanel}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}
      {showPlayerProfile && selectedPlayerProfile && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-4xl rounded-[24px] shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={closePlayerProfileModal}
            className="absolute top-4 right-4 text-2xl text-gray-500 hover:text-black z-10 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm"
          >
            ×
          </button>

          {/* Header Section */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-b border-green-100 p-6 rounded-t-[24px]">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                {renderPlayerPhoto(selectedPlayerProfile, "w-20 h-20")}
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-slate-900 mb-1">
                  {selectedPlayerProfile.fullName}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {selectedPlayerProfile.playerRole || "Player"}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {selectedPlayerProfile.ageCategory || "U/A"}
                  </span>
                  <span className="text-sm text-gray-600">
                    ID: {selectedPlayerProfile.playerId}
                  </span>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>📧 {selectedPlayerProfile.email || "No email"}</p>
                  <p>📱 {selectedPlayerProfile.phone || "No phone"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="p-6">
            {/* Personal Information */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <div className="w-1 h-6 bg-green-500 rounded-full"></div>
                Personal Information
              </h4>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Age</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.age || "-"} years
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Gender</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.gender || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Player ID</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.playerId || "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* Cricket Information */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
                Cricket Information
              </h4>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Player Role</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.playerRole || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Age Category</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.ageCategory || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Batting Style</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.battingStyle || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Bowling Style</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.bowlingStyle || "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* Assignment & Fee Information */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <div className="w-1 h-6 bg-purple-500 rounded-full"></div>
                Assignment & Fee Information
              </h4>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Assigned Coaches</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.assignedCoachDetails?.length
                      ? selectedPlayerProfile.assignedCoachDetails.map((c) => c.name).join(", ")
                      : "Not assigned"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Fee Status</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedPlayerProfile.fee?.status || "Pending"}
                  </p>
                </div>
              </div>
            </div>

            {/* Close Button */}
            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                onClick={closePlayerProfileModal}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2.5 rounded-xl font-semibold transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
);

  const renderParentsTab = () => (
  <div>
    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
      <h3 className="text-lg md:text-xl font-bold text-slate-900">Parents</h3>

      <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
        <input
          type="text"
          placeholder="Search by name, email, phone, child..."
          value={parentSearch}
          onChange={(e) => setParentSearch(e.target.value)}
          className="border border-gray-300 rounded-xl px-3 py-2 w-full xl:w-[330px] outline-none focus:border-green-600 text-sm"
        />

        <button
          onClick={() => {
            setParentError("");
            setNewParent({
              fullName: "",
              email: "",
              phone: "",
              relation: "Parent",
              childName: "",
              childPlayerId: "",
            });
            setShowAddParent(true);
          }}
          className="bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-colors"
        >
          Add Parent
        </button>
      </div>
    </div>

    {filteredParents.length === 0 ? (
      <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-[20px] p-8 text-center">
        <div className="text-4xl mb-3">👨‍👩‍👦</div>
        <p className="font-semibold text-slate-900 text-lg mb-2">
          No parents found
        </p>
        <p className="text-gray-600 text-sm">
          Try adjusting your search criteria or add a new parent.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {filteredParents.map((parent) => {
          const linkedChild = getParentChild(parent);
          return (
            <div
              key={parent._id}
              className="bg-white border border-gray-200 rounded-[16px] p-4 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                {/* Profile Image */}
                <div className="flex-shrink-0">
                  {renderParentPhoto(parent, "w-12 h-12")}
                </div>

                {/* Parent Info */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-slate-900 text-sm md:text-base truncate">
                    {parent.fullName}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-800">
                      {parent.relation || "Parent"}
                    </span>
                    {linkedChild && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Child: {linkedChild.fullName}
                      </span>
                    )}
                    <span className="text-xs text-gray-500">
                      {parent.email}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => openParentProfileModal(parent)}
                    className="bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                  >
                    Parent Account
                  </button>

                  {linkedChild && (
                    <button
                      onClick={() => updateFee(linkedChild.playerId, linkedChild.fee)}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                    >
                      Update Child Fee
                    </button>
                  )}

                  <button
                    onClick={() => blockParent(parent._id)}
                    className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                  >
                    Block
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    )}

    {showAddParent && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-2xl rounded-[24px] shadow-2xl p-4 md:p-5 relative max-h-[90vh] overflow-y-auto">
          <button
            type="button"
            onClick={() => setShowAddParent(false)}
            className="absolute top-4 right-5 text-2xl text-gray-500 hover:text-black"
            aria-label="Close add parent form"
          >
            ×
          </button>
          <h3 className="text-2xl font-bold text-slate-900 mb-5">
            Add New Parent
          </h3>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              addParent();
            }}
          >
            <div className="grid md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={newParent.fullName}
                onChange={(event) =>
                  setNewParent((parent) => ({
                    ...parent,
                    fullName: event.target.value,
                  }))
                }
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newParent.email}
                onChange={(event) => handleParentEmailChange(event.target.value)}
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
              <input
                type="tel"
                placeholder="Phone Number"
                value={newParent.phone}
                onChange={(event) =>
                  setNewParent((parent) => ({
                    ...parent,
                    phone: event.target.value,
                  }))
                }
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
              <input
                type="text"
                placeholder="Relation"
                value={newParent.relation}
                onChange={(event) =>
                  setNewParent((parent) => ({
                    ...parent,
                    relation: event.target.value,
                  }))
                }
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
              <input
                type="text"
                placeholder="Child Name"
                value={newParent.childName}
                onChange={(event) =>
                  setNewParent((parent) => ({
                    ...parent,
                    childName: event.target.value,
                  }))
                }
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
              <input
                type="text"
                placeholder="Child Player ID"
                value={newParent.childPlayerId}
                onChange={(event) =>
                  setNewParent((parent) => ({
                    ...parent,
                    childPlayerId: event.target.value.toUpperCase(),
                  }))
                }
                className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
                required
              />
            </div>

            {parentError && (
              <p className="text-red-500 text-sm mt-4">{parentError}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                type="submit"
                className="flex-1 bg-green-700 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold"
              >
                Save Parent
              </button>
              <button
                type="button"
                onClick={() => setShowAddParent(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {showParentProfile && selectedParentProfile && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
    <div className="bg-white w-full max-w-4xl rounded-[24px] shadow-2xl relative max-h-[90vh] overflow-y-auto">
      <button
        onClick={closeParentProfileModal}
        className="absolute top-4 right-4 text-2xl text-gray-500 hover:text-black z-10 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm"
      >
        ×
      </button>

      {/* Header Section */}
      <div className="bg-gradient-to-br from-violet-50 to-purple-50 border-b border-violet-100 p-6 rounded-t-[24px]">
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0">
            {renderParentPhoto(selectedParentProfile, "w-20 h-20")}
          </div>
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-slate-900 mb-1">
              {selectedParentProfile.fullName}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-800">
                {selectedParentProfile.relation || "Parent"}
              </span>
            </div>
            <div className="text-sm text-gray-600 space-y-1">
              <p>📧 {selectedParentProfile.email || "No email"}</p>
              <p>📱 {selectedParentProfile.phone || "No phone"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-6">
        {/* Parent Information */}
        <div className="mb-6">
          <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <div className="w-1 h-6 bg-violet-500 rounded-full"></div>
            Parent Information
          </h4>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-violet-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Full Name</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.fullName || "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-violet-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Relation</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.relation || "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-violet-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Email</p>
              </div>
              <p className="text-base font-semibold text-slate-900 break-words">
                {selectedParentProfile.email || "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-violet-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Phone</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.phone || "-"}
              </p>
            </div>
          </div>
        </div>

        {/* Child Information */}
        <div className="mb-6">
          <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <div className="w-1 h-6 bg-green-500 rounded-full"></div>
            Child Information
          </h4>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Child Name</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.linkedChild?.fullName ||
                  selectedParentProfile.childName ||
                  "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Player ID</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.linkedChild?.playerId ||
                  selectedParentProfile.childPlayerId ||
                  "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Age Category</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.linkedChild?.ageCategory || "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Player Role</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.linkedChild?.playerRole || "-"}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <p className="text-sm font-medium text-gray-700">Fee Status</p>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {selectedParentProfile.linkedChild?.fee?.status || "Pending"}
              </p>
            </div>
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-4 border-t border-gray-100">
          <button
            onClick={closeParentProfileModal}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2.5 rounded-xl font-semibold transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  </div>
)}  </div>
);
  const renderCoachesTab = () => (
  <div>
    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
      <h3 className="text-lg md:text-xl font-bold text-slate-900">Coaches</h3>
      <button
        onClick={() => {
          setCoachError("");
          setShowAddCoach(true);
        }}
        className="bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm w-full sm:w-auto xl:w-auto transition-colors"
      >
        Add Coach
      </button>
    </div>

    {coachSummary.length === 0 ? (
      <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-[20px] p-8 text-center">
        <div className="text-4xl mb-3">🧑‍🏫</div>
        <p className="font-semibold text-slate-900 text-lg mb-2">
          No coaches found
        </p>
        <p className="text-gray-600 text-sm">
          Add your first coach to get started.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {coachSummary.map((coach) => (
          <div
            key={coach._id}
            className="bg-white border border-gray-200 rounded-[16px] p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              {/* Profile Image */}
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                  {coach.name?.charAt(0)?.toUpperCase() || "C"}
                </div>
              </div>

              {/* Coach Info */}
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-slate-900 text-sm md:text-base truncate">
                  {coach.name}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {coach.role || "Coach"}
                  </span>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {coach.count} players assigned
                  </span>
                  {coach.time && (
                    <span className="text-xs text-gray-500">
                      {coach.time}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => openCoachPlayersModal(coach)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Assigned Players
                </button>
                <button
                  onClick={() => openCoachProfileModal(coach)}
                  className="bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Coach Profile
                </button>
                <button
                  onClick={() => deleteCoach(coach._id)}
                  className="bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded-lg font-medium text-xs md:text-sm transition-colors"
                >
                  Remove Coach
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

    {showAddCoach && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-xl rounded-[24px] shadow-2xl p-4 md:p-5 relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={() => setShowAddCoach(false)}
            className="absolute top-4 right-5 text-2xl text-gray-500 hover:text-black"
          >
            ×
          </button>
          <h3 className="text-2xl font-bold text-slate-900 mb-5">Add New Coach</h3>

          <div className="grid md:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Coach Name"
              value={newCoach.name}
              onChange={(e) => setNewCoach({ ...newCoach, name: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />
            <input
              type="email"
              placeholder="Coach Email"
              value={newCoach.email}
              onChange={(e) => setNewCoach({ ...newCoach, email: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />
            <input
              type="password"
              placeholder="Password"
              value={newCoach.password}
              onChange={(e) => setNewCoach({ ...newCoach, password: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />
            <input
              type="text"
              placeholder="Role"
              value={newCoach.role}
              onChange={(e) => setNewCoach({ ...newCoach, role: e.target.value })}
              className="border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-600"
            />
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Timing"
                value={newCoach.time}
                onChange={(e) => setNewCoach({ ...newCoach, time: e.target.value })}
                className="border border-gray-300 rounded-xl px-4 py-2.5 w-full outline-none focus:border-green-600"
              />
            </div>
          </div>

          {coachError && <p className="text-red-500 text-sm mt-4">{coachError}</p>}

          <div className="flex flex-col sm:flex-row gap-3 mt-6">
            <button
              onClick={addCoach}
              className="flex-1 bg-green-700 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold"
            >
              Save Coach
            </button>
            <button
              onClick={() => setShowAddCoach(false)}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}

    {showCoachPlayers && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-4xl rounded-[24px] shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={closeCoachPlayersModal}
            className="absolute top-4 right-4 text-2xl text-gray-500 hover:text-black z-10 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm"
          >
            ×
          </button>

          {/* Header Section */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-blue-100 p-6 rounded-t-[24px]">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl">
                  {selectedCoachEmail?.charAt(0)?.toUpperCase() || "C"}
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-900 mb-1">
                  Assigned Players
                </h3>
                <p className="text-gray-600 text-sm">
                  Players assigned to this coach with their latest feedback
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {selectedCoachPlayers.length} players
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="p-6">
            {selectedCoachPlayers.length === 0 ? (
              <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-[20px] p-8 text-center">
                <div className="text-4xl mb-3">🏏</div>
                <p className="font-semibold text-slate-900 text-lg mb-2">
                  No players assigned
                </p>
                <p className="text-gray-600 text-sm">
                  This coach has no assigned players yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedCoachPlayers.map((player) => {
                  const latestFeedback = player.coachFeedbacks?.filter(
                    (item) => item.coachEmail === selectedCoachEmail
                  ).slice(-1)[0]; // Get the most recent feedback

                  return (
                    <div
                      key={player._id}
                      className="bg-white border border-gray-200 rounded-[16px] p-5 shadow-sm hover:shadow-md transition-shadow"
                    >
                      {/* Player Header */}
                      <div className="flex items-center gap-4 mb-4">
                        <div className="flex-shrink-0">
                          {renderPlayerPhoto(player, "w-14 h-14")}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-slate-900 text-lg truncate">
                            {player.fullName}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              {player.playerRole || "Player"}
                            </span>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {player.ageCategory || "U/A"}
                            </span>
                            <span className="text-xs text-gray-500">
                              ID: {player.playerId}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            Parent: {player.parentName || "Not specified"}
                          </p>
                        </div>
                      </div>

                      {/* Feedback Section */}
                      <div className="border-t border-gray-100 pt-4">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-1 h-4 bg-amber-500 rounded-full"></div>
                          <h5 className="font-semibold text-slate-900 text-sm">Latest Feedback</h5>
                        </div>

                        {latestFeedback ? (
                          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-xs text-amber-700 font-medium">📅</span>
                                  <span className="text-xs text-amber-700 font-medium">
                                    {latestFeedback.date
                                      ? new Date(latestFeedback.date).toLocaleDateString("en-GB", {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric"
                                        })
                                      : "Date not available"}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-900 leading-relaxed">
                                  {latestFeedback.feedback}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                            <div className="text-2xl mb-2">💬</div>
                            <p className="text-sm text-gray-500 font-medium">
                              No feedback available
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Coach hasn't provided feedback for this player yet
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Close Button */}
            <div className="flex justify-end pt-6 border-t border-gray-100 mt-6">
              <button
                onClick={closeCoachPlayersModal}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2.5 rounded-xl font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    {showCoachProfile && selectedCoachProfile && (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center px-3 md:px-4 z-50">
        <div className="bg-white w-full max-w-4xl rounded-[24px] shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button
            onClick={closeCoachProfileModal}
            className="absolute top-4 right-4 text-2xl text-gray-500 hover:text-black z-10 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm"
          >
            ×
          </button>

          {/* Header Section */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-blue-100 p-6 rounded-t-[24px]">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-20 h-20 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-2xl">
                  {selectedCoachProfile.name?.charAt(0)?.toUpperCase() || "C"}
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-slate-900 mb-1">
                  {selectedCoachProfile.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {selectedCoachProfile.role || "Coach"}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {selectedCoachProfile.count || 0} players assigned
                  </span>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>📧 {selectedCoachProfile.email || "No email"}</p>
                  {selectedCoachProfile.time && <p>🕐 {selectedCoachProfile.time}</p>}
                </div>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="p-6">
            {/* Coach Information */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
                Coach Information
              </h4>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Full Name</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedCoachProfile.name || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Email</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900 break-words">
                    {selectedCoachProfile.email || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Role</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedCoachProfile.role || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Timing</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedCoachProfile.time || "-"}
                  </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <p className="text-sm font-medium text-gray-700">Assigned Players</p>
                  </div>
                  <p className="text-base font-semibold text-slate-900">
                    {selectedCoachProfile.count || 0} players
                  </p>
                </div>
              </div>
            </div>

            {/* Assigned Players List (if available) */}
            {selectedCoachProfile.assignedPlayers && selectedCoachProfile.assignedPlayers.length > 0 && (
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <div className="w-1 h-6 bg-green-500 rounded-full"></div>
                  Assigned Players
                </h4>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {selectedCoachProfile.assignedPlayers.map((player, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-sm">
                          {player.name?.charAt(0)?.toUpperCase() || "P"}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{player.name}</p>
                          <p className="text-xs text-gray-600">{player.playerId}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Close Button */}
            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                onClick={closeCoachProfileModal}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2.5 rounded-xl font-semibold transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
);
  const renderPlayerAttendanceTab = () => {
  const todayPlayerPresentCount = playerAttendanceRecords.filter(
    (item) => item.date === today && item.status === "Present"
  ).length;
  const todayPlayerAbsentCount = playerAttendanceRecords.filter(
    (item) => item.date === today && item.status === "Absent"
  ).length;
  const overallPresent = playerAttendanceRecords.filter(
    (item) => item.status === "Present"
  ).length;
  const overallTotal = playerAttendanceRecords.length || 1;
  const overallPercentage = ((overallPresent / overallTotal) * 100).toFixed(2);

  const playerMonthlySummary = players.map((player) => {
    const playerRecords = playerAttendanceRecords.filter(
      (item) => item.playerId === player.playerId
    );
    const grouped = {};

    playerRecords.forEach((item) => {
      const key = monthLong(item.date);
      if (!grouped[key]) {
        grouped[key] = {
          monthKey: key,
          monthLabel: monthShort(item.date),
          presentDays: 0,
          workingDays: 0,
        };
      }
      grouped[key].workingDays += 1;
      if (item.status === "Present") grouped[key].presentDays += 1;
    });

    const monthCards = Object.values(grouped).map((m) => ({
      ...m,
      percentage:
        m.workingDays > 0
          ? ((m.presentDays / m.workingDays) * 100).toFixed(0)
          : 0,
    }));

    return { player, monthCards };
  });

  const selectedPlayerData =
    playerMonthlySummary.find(
      (item) => item.player.playerId === selectedPlayerId
    ) || playerMonthlySummary[0];

  const selectedPlayerDailyRecords = selectedPlayerData
    ? playerAttendanceRecords
        .filter((item) => item.playerId === selectedPlayerData.player.playerId)
        .map((item, index) => ({
          id: index + 1,
          date: new Date(item.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          session: item.session || "Morning",
          status: item.status,
          rawDate: item.date,
        }))
        .sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate))
    : [];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 bg-white rounded-[20px] border border-gray-200 shadow-sm">
        <div>
          <h3 className="text-xl md:text-2xl font-bold text-slate-900">
            Player Attendance
          </h3>
          <p className="text-gray-600 mt-1 text-sm md:text-base">
            Track and manage player attendance records
          </p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <p className="text-blue-700 font-semibold text-sm">Today's Date</p>
          <p className="text-blue-900 font-bold text-lg">{today}</p>
        </div>
      </div>

      {/* Overall Attendance Summary */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-[24px] p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 md:h-16 md:w-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl md:text-3xl">
              👦
            </div>
            <div>
              <h4 className="text-lg md:text-xl font-bold text-slate-900">
                Overall Attendance
              </h4>
              <p className="text-slate-600 mt-1">Total attendance percentage across all players</p>
            </div>
          </div>

          <div className="text-center md:text-right">
            <div className="text-3xl md:text-4xl font-bold text-blue-900 mb-1">
              {overallPercentage}%
            </div>
            <p className="text-slate-500 font-medium">Attendance Rate</p>
            <div className="flex items-center justify-center md:justify-end gap-2 mt-2">
              <div className="text-xs text-slate-500">
                {overallPresent} of {overallTotal} sessions
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Attendance Stats */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-[20px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-700 font-semibold text-sm">Present Today</p>
              <h4 className="text-2xl md:text-3xl font-bold text-green-800 mt-1">
                {todayPlayerPresentCount}
              </h4>
              <p className="text-green-600 text-xs mt-1">Players marked present</p>
            </div>
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-green-100 flex items-center justify-center text-xl">

            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-[20px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-700 font-semibold text-sm">Absent Today</p>
              <h4 className="text-2xl md:text-3xl font-bold text-red-800 mt-1">
                {todayPlayerAbsentCount}
              </h4>
              <p className="text-red-600 text-xs mt-1">Players marked absent</p>
            </div>
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-red-100 flex items-center justify-center text-xl">

            </div>
          </div>
        </div>
      </div>

      {/* Player Selection */}
      <div className="bg-white border border-gray-200 rounded-[20px] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-lg">
          </div>
          <h4 className="text-lg md:text-xl font-bold text-slate-900">
            View Individual Player Attendance
          </h4>
        </div>
        <select
          value={selectedPlayerId}
          onChange={(e) => setSelectedPlayerId(e.target.value)}
          className="border border-gray-300 rounded-xl px-4 py-3 w-full md:w-[320px] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
        >
          {players.length === 0 ? (
            <option value="">No Players Available</option>
          ) : (
            players.map((player) => (
              <option key={player.playerId} value={player.playerId}>
                {player.fullName} (ID: {player.playerId})
              </option>
            ))
          )}
        </select>
      </div>

      {selectedPlayerData && (
        <>
          {/* Monthly Attendance Overview */}
          <div className="bg-gradient-to-br from-slate-50 to-gray-50 border border-gray-200 rounded-[24px] p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-6">
              {renderPlayerPhoto(selectedPlayerData.player, "w-14 h-14")}
              <div>
                <h4 className="text-xl md:text-2xl font-bold text-slate-900 break-words">
                  {selectedPlayerData.player.fullName}
                </h4>
                <p className="text-slate-600 mt-1">Monthly Attendance Summary</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {selectedPlayerData.monthCards.length === 0 ? (
                <div className="col-span-full bg-white border border-gray-200 rounded-xl p-6 text-center">
                  <div className="text-gray-400 text-4xl mb-2">📅</div>
                  <p className="text-gray-600 font-medium">No monthly attendance records found</p>
                  <p className="text-gray-500 text-sm mt-1">Attendance data will appear here once available</p>
                </div>
              ) : (
                selectedPlayerData.monthCards.map((item, index) => (
                  <div
                    key={index}
                    className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="h-12 w-12 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-600 flex flex-col items-center justify-center font-bold">
                        <span className="text-xs">📅</span>
                        <span className="text-xs leading-tight">{item.monthLabel}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl md:text-3xl font-bold text-blue-900">
                          {item.percentage}%
                        </div>
                        <div className="text-xs text-slate-500">Attendance</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Present Days</span>
                        <span className="font-bold text-green-700">{item.presentDays}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Working Days</span>
                        <span className="font-bold text-slate-900">{item.workingDays}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Daily Attendance Table */}
          <div className="bg-white border border-gray-200 rounded-[24px] p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-lg">
                📋
              </div>
              <h4 className="text-xl md:text-2xl font-bold text-slate-900 break-words">
                {selectedPlayerData.player.fullName} - Daily Attendance Records
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Date
                    </th>
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Session
                    </th>
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPlayerDailyRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan="3"
                        className="py-8 px-6 text-center"
                      >
                        <div className="text-gray-400 text-4xl mb-2">📭</div>
                        <p className="text-gray-600 font-medium">No daily attendance records found</p>
                        <p className="text-gray-500 text-sm mt-1">Daily attendance data will appear here</p>
                      </td>
                    </tr>
                  ) : (
                    selectedPlayerDailyRecords.map((record) => (
                      <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6 text-slate-800 font-medium">{record.date}</td>
                        <td className="py-4 px-6 text-slate-800">{record.session}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                              record.status === "Present"
                                ? "bg-green-100 text-green-800 border border-green-200"
                                : "bg-red-100 text-red-800 border border-red-200"
                            }`}
                          >
                            {record.status === "Present" ? "" : ""} {record.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

    </div>
  );
};
const renderCoachAttendanceTab = () => {
  const todayCoachPresentCount = coachAttendance.filter(
    (item) => item.date === today && item.status === "Present"
  ).length;
  const todayCoachAbsentCount = coachAttendance.filter(
    (item) => item.date === today && item.status === "Absent"
  ).length;
  const overallPresent = coachAttendance.filter(
    (item) => item.status === "Present"
  ).length;
  const overallTotal = coachAttendance.length || 1;
  const overallPercentage = ((overallPresent / overallTotal) * 100).toFixed(2);

  const coachMonthlySummary = coachList.map((coach) => {
    const coachRecords = coachAttendance.filter(
      (item) => item.coachEmail === coach.email
    );
    const grouped = {};

    coachRecords.forEach((item) => {
      const key = monthLong(item.date);
      if (!grouped[key]) {
        grouped[key] = {
          monthKey: key,
          monthLabel: monthShort(item.date),
          presentDays: 0,
          workingDays: 0,
        };
      }
      grouped[key].workingDays += 1;
      if (item.status === "Present") grouped[key].presentDays += 1;
    });

    const monthCards = Object.values(grouped).map((m) => ({
      ...m,
      percentage:
        m.workingDays > 0
          ? ((m.presentDays / m.workingDays) * 100).toFixed(0)
          : 0,
    }));

    return { coach, monthCards };
  });

  const selectedCoachData =
    coachMonthlySummary.find((item) => item.coach.email === selectedCoachEmail) ||
    coachMonthlySummary[0];

  const selectedCoachDailyRecords = selectedCoachData
    ? coachAttendance
        .filter((item) => item.coachEmail === selectedCoachData.coach.email)
        .map((item, index) => ({
          id: index + 1,
          date: new Date(item.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          session: item.session || "Morning",
          status: item.status,
          rawDate: item.date,
        }))
        .sort((a, b) => new Date(a.rawDate) - new Date(b.rawDate))
    : [];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 bg-white rounded-[20px] border border-gray-200 shadow-sm">
        <div>
          <h3 className="text-xl md:text-2xl font-bold text-slate-900">
            Coach Attendance
          </h3>
          <p className="text-gray-600 mt-1 text-sm md:text-base">
            Track and manage coach attendance records
          </p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <p className="text-blue-700 font-semibold text-sm">Today's Date</p>
          <p className="text-blue-900 font-bold text-lg">{today}</p>
        </div>
      </div>

      {/* Overall Attendance Summary */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-[24px] p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 md:h-16 md:w-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl md:text-3xl">
              🧑‍🏫
            </div>
            <div>
              <h4 className="text-lg md:text-xl font-bold text-slate-900">
                Overall Attendance
              </h4>
              <p className="text-slate-600 mt-1">Total attendance percentage across all coaches</p>
            </div>
          </div>

          <div className="text-center md:text-right">
            <div className="text-3xl md:text-4xl font-bold text-blue-900 mb-1">
              {overallPercentage}%
            </div>
            <p className="text-slate-500 font-medium">Attendance Rate</p>
            <div className="flex items-center justify-center md:justify-end gap-2 mt-2">
              <div className="text-xs text-slate-500">
                {overallPresent} of {overallTotal} sessions
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Attendance Stats */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-[20px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-700 font-semibold text-sm">Present Today</p>
              <h4 className="text-2xl md:text-3xl font-bold text-green-800 mt-1">
                {todayCoachPresentCount}
              </h4>
              <p className="text-green-600 text-xs mt-1">Coaches marked present</p>
            </div>
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-green-100 flex items-center justify-center text-xl">

            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-[20px] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-700 font-semibold text-sm">Absent Today</p>
              <h4 className="text-2xl md:text-3xl font-bold text-red-800 mt-1">
                {todayCoachAbsentCount}
              </h4>
              <p className="text-red-600 text-xs mt-1">Coaches marked absent</p>
            </div>
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-red-100 flex items-center justify-center text-xl">

            </div>
          </div>
        </div>
      </div>

      {/* Coach Attendance Management */}
      <div className="bg-white border border-gray-200 rounded-[24px] p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center text-lg">

          </div>
          <div>
            <h4 className="text-xl md:text-2xl font-bold text-slate-900">
              Mark Today's Coach Attendance
            </h4>
            <p className="text-slate-600 mt-1">Update attendance status for each coach</p>
          </div>
        </div>

        <div className="space-y-4">
          {coachList.map((coach) => {
            const todayStatus = coachAttendance.find(
              (item) => item.coachEmail === coach.email && item.date === today
            )?.status;

            return (
              <div
                key={coach._id}
                className="border border-gray-200 rounded-xl p-5 bg-gradient-to-r from-gray-50 to-white shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg flex-shrink-0">
                      {coach.name?.charAt(0)?.toUpperCase() || "C"}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-lg break-words">
                        {coach.name}
                      </p>
                      <p className="text-gray-600 text-sm md:text-base break-words">
                        {coach.role}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">Today's Status:</span>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                            todayStatus === "Present"
                              ? "bg-green-100 text-green-800 border border-green-200"
                              : todayStatus === "Absent"
                              ? "bg-red-100 text-red-800 border border-red-200"
                              : "bg-gray-100 text-gray-800 border border-gray-200"
                          }`}
                        >
                          {todayStatus === "Present" && " "}
                          {todayStatus === "Absent" && " "}
                          {todayStatus || "Not Marked"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto lg:justify-end">
                    <button
                      onClick={() => markCoachAttendance(coach.email, "Present")}
                      className={`px-6 py-3 rounded-xl font-bold text-white flex-1 sm:flex-none transition-all ${
                        todayStatus === "Present"
                          ? "bg-green-700 shadow-lg scale-105"
                          : "bg-green-600 hover:bg-green-500 hover:shadow-md"
                      }`}
                    >
                       Present
                    </button>
                    <button
                      onClick={() => markCoachAttendance(coach.email, "Absent")}
                      className={`px-6 py-3 rounded-xl font-bold text-white flex-1 sm:flex-none transition-all ${
                        todayStatus === "Absent"
                          ? "bg-red-700 shadow-lg scale-105"
                          : "bg-red-600 hover:bg-red-500 hover:shadow-md"
                      }`}
                    >
                       Absent
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Coach Selection */}
      <div className="bg-white border border-gray-200 rounded-[20px] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-lg">

          </div>
          <h4 className="text-lg md:text-xl font-bold text-slate-900">
            View Individual Coach Attendance
          </h4>
        </div>
        <select
          value={selectedCoachEmail}
          onChange={(e) => setSelectedCoachEmail(e.target.value)}
          className="border border-gray-300 rounded-xl px-4 py-3 w-full md:w-[320px] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
        >
          {coachList.map((coach) => (
            <option key={coach._id} value={coach.email}>
              {coach.name} ({coach.role})
            </option>
          ))}
        </select>
      </div>

      {selectedCoachData && (
        <>
          {/* Monthly Attendance Overview */}
          <div className="bg-gradient-to-br from-slate-50 to-gray-50 border border-gray-200 rounded-[24px] p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl">
                {selectedCoachData.coach.name?.charAt(0)?.toUpperCase() || "C"}
              </div>
              <div>
                <h4 className="text-xl md:text-2xl font-bold text-slate-900 break-words">
                  {selectedCoachData.coach.name}
                </h4>
                <p className="text-slate-600 mt-1">Monthly Attendance Summary</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {selectedCoachData.monthCards.length === 0 ? (
                <div className="col-span-full bg-white border border-gray-200 rounded-xl p-6 text-center">
                  <div className="text-gray-400 text-4xl mb-2">📅</div>
                  <p className="text-gray-600 font-medium">No monthly attendance records found</p>
                  <p className="text-gray-500 text-sm mt-1">Attendance data will appear here once available</p>
                </div>
              ) : (
                selectedCoachData.monthCards.map((item, index) => (
                  <div
                    key={index}
                    className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="h-12 w-12 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-600 flex flex-col items-center justify-center font-bold">
                        <span className="text-xs">📅</span>
                        <span className="text-xs leading-tight">{item.monthLabel}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl md:text-3xl font-bold text-blue-900">
                          {item.percentage}%
                        </div>
                        <div className="text-xs text-slate-500">Attendance</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Present Days</span>
                        <span className="font-bold text-green-700">{item.presentDays}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">Working Days</span>
                        <span className="font-bold text-slate-900">{item.workingDays}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Daily Attendance Table */}
          <div className="bg-white border border-gray-200 rounded-[24px] p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-lg">
                📋
              </div>
              <h4 className="text-xl md:text-2xl font-bold text-slate-900 break-words">
                {selectedCoachData.coach.name} - Daily Attendance Records
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Date
                    </th>
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Session
                    </th>
                    <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                       Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedCoachDailyRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan="3"
                        className="py-8 px-6 text-center"
                      >
                        <div className="text-gray-400 text-4xl mb-2">📭</div>
                        <p className="text-gray-600 font-medium">No daily attendance records found</p>
                        <p className="text-gray-500 text-sm mt-1">Daily attendance data will appear here</p>
                      </td>
                    </tr>
                  ) : (
                    selectedCoachDailyRecords.map((record) => (
                      <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6 text-slate-800 font-medium">{record.date}</td>
                        <td className="py-4 px-6 text-slate-800">{record.session}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${
                              record.status === "Present"
                                ? "bg-green-100 text-green-800 border border-green-200"
                                : "bg-red-100 text-red-800 border border-red-200"
                            }`}
                          >
                            {record.status === "Present" ? "" : ""} {record.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
const renderFeesTab = () => (
  <div className="space-y-6">
    {/* Header Section */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 bg-white rounded-[20px] border border-gray-200 shadow-sm">
      <div>
        <h3 className="text-xl md:text-2xl font-bold text-slate-900">
          Fee Payment
        </h3>
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
        <p className="text-blue-700 font-semibold text-sm">Total Players</p>
        <p className="text-blue-900 font-bold text-lg">{players.length}</p>
      </div>
    </div>

    {/* Fee Summary Cards */}
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-[20px] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-700 font-semibold text-sm">Fees Collected</p>
            <h4 className="text-2xl md:text-3xl font-bold text-green-800 mt-1">
              ₹{totalFeesCollected}
            </h4>
            <p className="text-green-600 text-xs mt-1">Total amount received</p>
          </div>
          <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-green-100 flex items-center justify-center text-xl">
            💰
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-[20px] p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-red-700 font-semibold text-sm">Pending Fees</p>
            <h4 className="text-2xl md:text-3xl font-bold text-red-800 mt-1">
              ₹{totalPendingFees}
            </h4>
            <p className="text-red-600 text-xs mt-1">Outstanding payments</p>
          </div>
          <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-red-100 flex items-center justify-center text-xl">
            ⏳
          </div>
        </div>
      </div>
    </div>

    {/* Fee Details Table */}
    <div className="bg-white border border-gray-200 rounded-[24px] p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-lg">

        </div>
        <h4 className="text-xl md:text-2xl font-bold text-slate-900">
          Player Fee Details
        </h4>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
               Player Name
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Payment Date
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Total Fee
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Paid
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Due
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Status
              </th>
              <th className="py-4 px-6 text-left text-blue-900 font-bold text-base">
                 Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {players.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="py-8 px-6 text-center"
                >
                  <div className="text-gray-400 text-4xl mb-2">👥</div>
                  <p className="text-gray-600 font-medium">No players found</p>
                  <p className="text-gray-500 text-sm mt-1">Player data will appear here once available</p>
                </td>
              </tr>
            ) : (
              players.map((player) => (
                <tr key={player._id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      {renderPlayerPhoto(player, "w-10 h-10")}
                      <div>
                        <p className="font-bold text-slate-900 text-sm md:text-base break-words">
                          {player.fullName}
                        </p>
                        <p className="text-gray-500 text-xs">ID: {player.playerId}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-6 text-slate-800 font-medium">
                    {player.fee?.date
                      ? new Date(player.fee.date).toLocaleDateString("en-GB")
                      : <span className="text-gray-400">-</span>}
                  </td>

                  <td className="py-4 px-6">
                    <span className="font-bold text-slate-900 text-sm md:text-base">
                      ₹{player.fee?.amount || player.fee?.monthlyFee || 0}
                    </span>
                  </td>

                  <td className="py-4 px-6">
                    <span className="font-bold text-green-700 text-sm md:text-base">
                      ₹{player.fee?.paidAmount || 0}
                    </span>
                  </td>

                  <td className="py-4 px-6">
                    <span className={`font-bold text-sm md:text-base ${
                      (player.fee?.dueAmount || 0) > 0 ? 'text-red-700' : 'text-green-700'
                    }`}>
                      ₹{player.fee?.dueAmount || 0}
                    </span>
                  </td>

                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold ${
                        player.fee?.status === "Paid"
                          ? "bg-green-100 text-green-800 border border-green-200"
                          : player.fee?.status === "Partial"
                          ? "bg-yellow-100 text-yellow-800 border border-yellow-200"
                          : "bg-red-100 text-red-800 border border-red-200"
                      }`}
                    >
                      {player.fee?.status === "Paid" && " "}
                      {player.fee?.status === "Partial" && "⏳ "}
                      {(!player.fee?.status || player.fee?.status === "Pending") && " "}
                      {player.fee?.status || "Pending"}
                    </span>
                  </td>

                  <td className="py-4 px-6">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        onClick={() => updateFee(player.playerId, player.fee)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors"
                      >
                         Update Fee
                      </button>

                      {player.fee?.status !== "Paid" && (
                        <button
                          onClick={() => sendReminder(player.playerId)}
                          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors"
                        >
                           Send Reminder
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);const renderTournamentsTab = () => (
  <div className="space-y-6">
    {/* Header Section */}
    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-2 border-b border-gray-100">
      <div>
        <h3 className="text-xl md:text-2xl font-bold text-slate-900">
          Tournament Management
        </h3>
        <p className="text-gray-600 mt-1 text-sm md:text-base">
          Create, update and manage tournaments from a dedicated page.
        </p>
      </div>

      <div className="flex xl:justify-end">
        <button
          onClick={() => navigate("/tournaments")}
          className="bg-green-700 hover:bg-green-600 text-white px-4 py-2.5 rounded-xl font-semibold w-full sm:w-auto text-sm md:text-base transition-colors"
        >
          Open Tournament Page
        </button>
      </div>
    </div>

    {/* Summary Cards */}
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-[20px] p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-700 font-semibold text-sm">Total Tournaments</p>
            <h4 className="text-2xl md:text-3xl font-bold text-blue-800 mt-1">
              {tournaments.length}
            </h4>
          </div>
          <div className="h-12 w-12 md:h-14 md:w-14 rounded-full bg-blue-100 flex items-center justify-center text-2xl">

          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-[20px] p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-700 font-semibold text-sm">Upcoming</p>
            <h4 className="text-2xl md:text-3xl font-bold text-amber-800 mt-1">
              {totalUpcomingTournaments}
            </h4>
          </div>
          <div className="h-12 w-12 md:h-14 md:w-14 rounded-full bg-amber-100 flex items-center justify-center text-2xl">

          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-[20px] p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-700 font-semibold text-sm">Open / Active</p>
            <h4 className="text-2xl md:text-3xl font-bold text-green-800 mt-1">
              {totalOpenOrActiveTournaments}
            </h4>
          </div>
          <div className="h-12 w-12 md:h-14 md:w-14 rounded-full bg-green-100 flex items-center justify-center text-2xl">

          </div>
        </div>
      </div>
    </div>

    {/* Tournaments List */}
    {tournaments.length === 0 ? (
      <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-[20px] p-6 text-center">
        <div className="text-4xl mb-3">🏆</div>
        <p className="font-semibold text-slate-900 text-lg mb-2">
          No tournaments yet
        </p>
        <p className="text-gray-600 text-sm">
          Click "Open Tournament Page" to create your first tournament.
        </p>
      </div>
    ) : (
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-slate-900 border-b border-gray-100 pb-2">
          Recent Tournaments
        </h4>
        {tournaments.slice(0, 6).map((item) => (
          <div
            key={item._id}
            className="bg-white border border-gray-200 rounded-[20px] p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            {/* Tournament Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
              <div className="flex-1">
                <h5 className="text-lg md:text-xl font-bold text-slate-900 mb-2">
                  {item.tournamentName}
                </h5>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {/* Status Badge */}
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    item.status === 'Active' ? 'bg-green-100 text-green-800' :
                    item.status === 'Open' ? 'bg-blue-100 text-blue-800' :
                    item.status === 'Upcoming' ? 'bg-amber-100 text-amber-800' :
                    item.status === 'Completed' ? 'bg-gray-100 text-gray-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {item.status}
                  </span>
                  {/* Category Badge */}
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                    {item.category}
                  </span>
                </div>
              </div>
            </div>

            {/* Tournament Details Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm">
                  📅
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Date</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.startDate} - {item.endDate}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-sm">
                  📍
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Venue</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-sm">
                  👥
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Eligible Players</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.eligiblePlayers?.length || 0} players
                  </p>
                </div>
              </div>
            </div>

            {/* Prize and Fee Information */}
            <div className="flex flex-wrap gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Entry Fee:</span>
                <span className="text-sm font-bold text-slate-900">₹{item.entryFee || 0}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Cash Prize:</span>
                <span className="text-sm font-bold text-green-700">₹{item.cashPrize || 0}</span>
              </div>
            </div>

            {/* Description */}
            {item.description && (
              <div className="border-t border-gray-100 pt-4">
                <p className="text-sm text-gray-700 leading-relaxed">
                  {item.description}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);
   const renderContent = () => {
    if (activeTab === "dashboard") return renderDashboardTab();
    if (activeTab === "players") return renderPlayersTab();
    if (activeTab === "parents") return renderParentsTab();
    if (activeTab === "coaches") return renderCoachesTab();
    if (activeTab === "playerAttendance") return renderPlayerAttendanceTab();
    if (activeTab === "coachAttendance") return renderCoachAttendanceTab();
    if (activeTab === "fees") return renderFeesTab();
    if (activeTab === "tournaments") return renderTournamentsTab();
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Sidebar: fixed and always visible */}
      <aside className="hidden lg:flex fixed top-0 left-0 h-screen w-64 bg-slate-950 text-white flex-col shadow-2xl z-30">
        <div className="flex flex-col h-full">
          <div className="px-5 py-6 border-b border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-green-400">Cricket Academy</p>
            <h2 className="text-2xl font-bold mt-2">Admin Panel</h2>
            <p className="text-slate-400 text-sm mt-2 leading-5">Manage players, parents, coaches, attendance and fee records.</p>
          </div>
          <div className="flex-1 flex flex-col justify-between px-4 py-4">
            <div className="space-y-2">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium transition-all duration-200 ${activeTab === item.key ? "bg-green-600 text-white shadow-lg" : "text-slate-200 hover:bg-slate-900"}`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span className="text-sm">{item.label}</span>
                </button>
              ))}
            </div>
            <div className="border-t border-slate-800 pt-4">
              <button
                onClick={handleAdminLogout}
                className="w-full bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl font-semibold"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area, scrollable */}
      <main className="flex-1 lg:ml-64 min-h-screen max-h-screen overflow-y-auto">
        <div className="p-4 md:p-6 lg:p-8">
          <div className="mb-8 rounded-[28px] bg-white border border-gray-200 shadow-sm px-6 py-7">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-2">
              Academy Control Panel
            </p>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 mt-3 max-w-3xl text-base leading-7">
              Manage players, parents, coaches, attendance, tournaments and academy operations from one premium dashboard.
            </p>
          </div>

          {activeTab === "dashboard" && (
            <div className="grid grid-cols-5 gap-6 mb-8">
              {stats.map((item, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl border border-gray-200 shadow-md p-6 border-l-4 border-green-600"
                >
                  <div className={`w-14 h-14 rounded-2xl ${item.bg} flex items-center justify-center font-bold border border-gray-200 shadow-sm mb-4`}>
                    {item.icon}
                  </div>
                  <p className="text-gray-500 text-sm">{item.title}</p>
                  <h3 className="text-2xl font-bold mt-2 break-words">
                    {item.value}
                  </h3>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white rounded-[30px] border border-gray-200 shadow-sm p-6 md:p-7 min-h-[520px]">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;