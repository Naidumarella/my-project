import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";

function PlayerDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("attendance");
  const [playerInfo, setPlayerInfo] = useState(null);
  const [allCoaches, setAllCoaches] = useState([]);
  const [playerAttendanceRecords, setPlayerAttendanceRecords] = useState([]);
  const [feeHistory, setFeeHistory] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [tournamentNotifications, setTournamentNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackInputs, setFeedbackInputs] = useState({});

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    age: "",
    gender: "",
    battingStyle: "",
    bowlingStyle: "",
    profilePhoto: "",
    profilePhotoFile: null,
    profilePhotoPreview: "",
  });

  const userName = localStorage.getItem("userName");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("playerData");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");

    if (!token || userRole !== "player") {
      navigate("/login", { replace: true });
      return;
    }

    const fetchDashboardData = async () => {
      try {
        const [profileRes, coachesRes, attendanceRes, tournamentRes] =
          await Promise.all([
            fetch(apiUrl("/api/users/me"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(apiUrl("/api/users/coaches")),
            fetch(apiUrl("/api/users/player-attendance"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(apiUrl("/api/tournaments/player"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);

        const profileData = await profileRes.json();
        const coachesData = await coachesRes.json();
        const attendanceData = await attendanceRes.json();
        const tournamentData = await tournamentRes.json();

        if (!profileRes.ok) {
          navigate("/login", { replace: true });
          return;
        }

        setPlayerInfo(profileData);
        setAllCoaches(Array.isArray(coachesData) ? coachesData : []);
        setPlayerAttendanceRecords(
          Array.isArray(attendanceData) ? attendanceData : []
        );
        setTournaments(
          Array.isArray(tournamentData?.tournaments)
            ? tournamentData.tournaments
            : []
        );
        setTournamentNotifications(
          Array.isArray(tournamentData?.notifications)
            ? tournamentData.notifications
            : []
        );

        localStorage.setItem("playerData", JSON.stringify(profileData));

        if (profileData?.playerId) {
          const feeHistoryRes = await fetch(
            apiUrl(`/api/users/fee-history?playerId=${profileData.playerId}`),
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          const feeHistoryData = await feeHistoryRes.json();
          setFeeHistory(Array.isArray(feeHistoryData) ? feeHistoryData : []);
        }
      } catch (error) {
        console.log(error);
        navigate("/login", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  useEffect(() => {
    if (playerInfo) {
      setProfileForm({
        fullName: playerInfo.fullName || "",
        phone: playerInfo.phone || "",
        age: playerInfo.age || "",
        gender: playerInfo.gender || "",
        battingStyle: playerInfo.battingStyle || "",
        bowlingStyle: playerInfo.bowlingStyle || "",
        profilePhoto: playerInfo.profilePhoto || "",
        profilePhotoFile: null,
        profilePhotoPreview: playerInfo.profilePhoto || "",
      });
    }
  }, [playerInfo]);

  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileForm((prev) => ({
        ...prev,
        profilePhotoFile: file,
        profilePhotoPreview: reader.result,
        profilePhoto: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCancelProfileEdit = () => {
    setIsEditingProfile(false);
    setProfileForm({
      fullName: playerInfo?.fullName || "",
      phone: playerInfo?.phone || "",
      age: playerInfo?.age || "",
      gender: playerInfo?.gender || "",
      battingStyle: playerInfo?.battingStyle || "",
      bowlingStyle: playerInfo?.bowlingStyle || "",
      profilePhoto: playerInfo?.profilePhoto || "",
      profilePhotoFile: null,
      profilePhotoPreview: playerInfo?.profilePhoto || "",
    });
  };

  const handleSaveProfile = async () => {
    const token = localStorage.getItem("token");

    if (!profileForm.fullName.trim()) {
      alert("Full Name is required");
      return;
    }

    try {
      setProfileSaving(true);

      const payload = {
        fullName: profileForm.fullName,
        phone: profileForm.phone,
        age: profileForm.age,
        gender: profileForm.gender,
        battingStyle: profileForm.battingStyle,
        bowlingStyle: profileForm.bowlingStyle,
        profilePhoto: profileForm.profilePhotoPreview || profileForm.profilePhoto,
      };

      const res = await fetch(apiUrl("/api/users/me"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        alert(data?.message || "Profile update failed");
        return;
      }

      const updatedPlayer = {
        ...playerInfo,
        ...payload,
        ...(data?.user || data),
      };

      setPlayerInfo(updatedPlayer);
      localStorage.setItem("playerData", JSON.stringify(updatedPlayer));
      localStorage.setItem("userName", updatedPlayer.fullName || "");

      setIsEditingProfile(false);
      alert("Profile updated successfully ✅");
    } catch (error) {
      console.log(error);
      alert("Something went wrong while updating profile");
    } finally {
      setProfileSaving(false);
    }
  };

  const submitFeedback = async (coach) => {
    const feedbackText = feedbackInputs[coach.email];

    if (!feedbackText?.trim()) {
      alert("write Feedback");
      return;
    }

    const token = localStorage.getItem("token");

    try {
      const res = await fetch(
        apiUrl(`/api/users/admin/update-performance/${playerInfo._id}`),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            coachFeedback: {
              coachEmail: coach.email,
              coachName: coach.name,
              playerName: playerInfo.fullName,
              feedback: feedbackText,
              date: new Date().toISOString(),
            },
          }),
        }
      );

      if (res.ok) {
        alert("Feedback submitted ✅");

        setFeedbackInputs((prev) => ({
          ...prev,
          [coach.email]: "",
        }));
      } else {
        alert("Failed");
      }
    } catch (err) {
      console.log(err);
    }
  };

  const activeAssignedCoaches = useMemo(() => {
    const assigned = Array.isArray(playerInfo?.assignedCoachDetails)
      ? playerInfo.assignedCoachDetails
      : [];

    if (!assigned.length) return [];

    if (!Array.isArray(allCoaches) || !allCoaches.length) {
      return assigned;
    }

    const coachMap = new Map(
      allCoaches.map((coach) => [
        coach.email?.toLowerCase(),
        {
          name: coach.fullName || coach.name || "",
          email: coach.email || "",
          role: coach.coachRole || coach.role || "Coach",
          time: coach.time || "Not Set",
        },
      ])
    );

    return assigned.map((coach) => {
      const liveCoach = coachMap.get(coach.email?.toLowerCase());
      return liveCoach || coach;
    });
  }, [playerInfo, allCoaches]);

  const fee = playerInfo?.fee || {
    monthlyFee: 0,
    paidAmount: 0,
    dueAmount: 0,
    status: "Pending",
    month: "",
    lastPaidOn: "",
    amount: 0,
  };

  const normalizeDate = (dateValue) => {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return "";
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };

  const isSameMonth = (dateValue, referenceDate = new Date()) => {
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return false;

    return (
      d.getFullYear() === referenceDate.getFullYear() &&
      d.getMonth() === referenceDate.getMonth()
    );
  };

  const playerOnlyAttendance = useMemo(() => {
    if (!playerInfo?.playerId) return [];

    return playerAttendanceRecords.filter(
      (item) => item.playerId === playerInfo.playerId
    );
  }, [playerAttendanceRecords, playerInfo]);

  const todayAttendanceStats = useMemo(() => {
    const todayKey = normalizeDate(new Date());

    const todayRecords = playerOnlyAttendance.filter(
      (item) => normalizeDate(item.date) === todayKey
    );

    const present = todayRecords.filter(
      (item) => item.status === "Present"
    ).length;

    const absent = todayRecords.filter(
      (item) => item.status === "Absent"
    ).length;

    const total = todayRecords.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return { present, absent, total, percentage };
  }, [playerOnlyAttendance]);

  const monthlyAttendanceStats = useMemo(() => {
    const monthlyRecords = playerOnlyAttendance.filter((item) =>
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
  }, [playerOnlyAttendance]);

  const dailyAttendanceRecords = useMemo(() => {
    if (!playerInfo?.playerId) return [];

    return playerAttendanceRecords
      .filter((item) => item.playerId === playerInfo.playerId)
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
      .sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
  }, [playerAttendanceRecords, playerInfo]);

  const sidebarItems = [
    { key: "profile", label: "My Profile", icon: "" },
    { key: "attendance", label: "Attendance", icon: "" },
    { key: "performance", label: "Performance", icon: "" },
    { key: "coach", label: "My Coaches", icon: "" },
    { key: "fees", label: "Fees", icon: "" },
    { key: "tournament", label: "Tournament", icon: "" },
    { key: "feedback", label: "Coach Feedback", icon: "" },
  ];

  const renderPlayerPhoto = (size = "w-14 h-14") => {
    if (playerInfo?.profilePhoto) {
      return (
        <img
          src={playerInfo.profilePhoto}
          alt={playerInfo.fullName || "Player"}
          className={`${size} rounded-2xl object-cover border border-gray-200 shadow-sm`}
        />
      );
    }

    return (
      <div
        className={`${size} rounded-2xl bg-green-100 text-green-700 flex items-center justify-center font-bold border border-green-200 shadow-sm`}
      >
        {playerInfo?.fullName?.charAt(0)?.toUpperCase() || "P"}
      </div>
    );
  };

  const profileCardClass =
    "bg-slate-50 border border-slate-200 rounded-[20px] p-4 shadow-sm";
  const profileLabelClass = "text-slate-500 text-sm";
  const profileValueClass = "text-xl font-bold text-slate-900 mt-2";

  const renderContent = () => {
    if (activeTab === "tournament") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">My Tournament Notifications</h3>
          {tournamentNotifications.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">
              No eligible tournament notifications available.
            </div>
          ) : (
            <div className="space-y-2">
              {tournamentNotifications.map((note) => (
                <div
                  key={note._id}
                  className="bg-blue-50 border border-blue-100 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-900 text-base">{note.title}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${note.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>{note.status}</span>
                  </div>
                  <p className="text-gray-700 text-sm">{note.message}</p>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-600">
                    <span>Date: {note.startDate} to {note.endDate}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-xl font-bold mt-6 mb-2">Eligible Tournaments</h3>
          {tournaments.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">
              No eligible tournaments available.
            </div>
          ) : (
            <div className="space-y-2">
              {tournaments.map((item) => (
                <div key={item._id} className="bg-white border border-gray-200 rounded-lg p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-base">{item.tournamentName}</p>
                    <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-600">
                      <span>Venue: {item.location}</span>
                      <span>Date: {item.startDate} to {item.endDate}</span>
                      <span>Category: {item.category}</span>
                      <span>Status: <span className={`font-semibold ${item.status === 'Open' ? 'text-green-700' : 'text-gray-700'}`}>{item.status}</span></span>
                      <span>Entry Fee: ₹{item.entryFee || 0}</span>
                      <span>Cash Prize: ₹{item.cashPrize || 0}</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-700 max-w-xs mt-1 md:mt-0">{item.description || "No description available."}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "profile") {
      return (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
            <div className="flex items-center gap-4">
              {renderPlayerPhoto("w-14 h-14")}
              <div>
                <h3 className="text-2xl font-bold text-slate-900">My Profile</h3>
                <p className="text-slate-500 mt-1 text-sm">
                  View and update your basic profile details.
                </p>
              </div>
            </div>

            {!isEditingProfile ? (
              <button
                onClick={() => setIsEditingProfile(true)}
                className="bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-2xl font-semibold"
              >
                Edit Profile
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={handleCancelProfileEdit}
                  className="bg-gray-200 hover:bg-gray-300 text-slate-800 px-5 py-2.5 rounded-2xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={profileSaving}
                  className="bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-2xl font-semibold disabled:opacity-70"
                >
                  {profileSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>

          {isEditingProfile && (
            <div className="bg-white border border-gray-200 rounded-[24px] p-5 md:p-6 shadow-sm">
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="flex flex-col items-center gap-3">
                  {profileForm.profilePhotoPreview ? (
                    <img
                      src={profileForm.profilePhotoPreview}
                      alt="Profile Preview"
                      className="w-28 h-28 rounded-3xl object-cover border border-gray-200 shadow-sm"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-3xl bg-green-100 text-green-700 flex items-center justify-center text-3xl font-bold border border-green-200 shadow-sm">
                      {profileForm.fullName?.charAt(0)?.toUpperCase() || "P"}
                    </div>
                  )}

                  <label className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2 rounded-xl cursor-pointer text-sm font-medium">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePhotoChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid md:grid-cols-2 gap-4 flex-1 w-full">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={profileForm.fullName}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Phone
                    </label>
                    <input
                      type="text"
                      name="phone"
                      value={profileForm.phone}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Age
                    </label>
                    <input
                      type="number"
                      name="age"
                      value={profileForm.age}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Gender
                    </label>
                    <select
                      name="gender"
                      value={profileForm.gender}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Batting Style
                    </label>
                    <input
                      type="text"
                      name="battingStyle"
                      value={profileForm.battingStyle}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Bowling Style
                    </label>
                    <input
                      type="text"
                      name="bowlingStyle"
                      value={profileForm.bowlingStyle}
                      onChange={handleProfileInputChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className={profileCardClass}>
              <p className={profileLabelClass}>Full Name</p>
              <h4 className={profileValueClass}>{playerInfo?.fullName || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Player ID</p>
              <h4 className={profileValueClass}>{playerInfo?.playerId || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Email</p>
              <h4 className={profileValueClass}>{playerInfo?.email || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Phone</p>
              <h4 className={profileValueClass}>{playerInfo?.phone || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Age</p>
              <h4 className={profileValueClass}>{playerInfo?.age || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Gender</p>
              <h4 className={profileValueClass}>{playerInfo?.gender || "-"}</h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Player Role</p>
              <h4 className={profileValueClass}>
                {playerInfo?.playerRole || "-"}
              </h4>
            </div>

            <div className={profileCardClass}>
              <p className={profileLabelClass}>Age Category</p>
              <h4 className={profileValueClass}>
                {playerInfo?.ageCategory || "-"}
              </h4>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === "attendance") {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-3">
            {renderPlayerPhoto("w-10 h-10")}
            <div>
              <h3 className="text-xl font-bold text-slate-900">Attendance Overview</h3>
              <p className="text-slate-500 text-sm">Track your daily and monthly attendance</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-gray-600 text-sm font-medium">Present Today</p>
              <h4 className="text-2xl font-bold text-green-700 mt-1">
                {todayAttendanceStats.present}
              </h4>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-gray-600 text-sm font-medium">Absent Today</p>
              <h4 className="text-2xl font-bold text-red-600 mt-1">
                {todayAttendanceStats.absent}
              </h4>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-gray-600 text-sm font-medium">Today's Rate</p>
              <h4 className="text-2xl font-bold text-blue-700 mt-1">
                {todayAttendanceStats.percentage}%
              </h4>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <h4 className="text-lg font-bold mb-3 text-slate-900">Monthly Summary</h4>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Player:</span> {playerInfo?.fullName || "-"}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Working Days:</span> {monthlyAttendanceStats.total || 0}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Present:</span> {monthlyAttendanceStats.present || 0}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Attendance Rate:</span>{" "}
                  <span className="font-bold text-blue-700">{monthlyAttendanceStats.percentage}%</span>
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <h4 className="text-lg font-bold mb-3 text-slate-900">Daily Attendance History</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="py-2 px-3 text-left text-sm font-semibold text-blue-900">Date</th>
                    <th className="py-2 px-3 text-left text-sm font-semibold text-blue-900">Session</th>
                    <th className="py-2 px-3 text-left text-sm font-semibold text-blue-900">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyAttendanceRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan="3"
                        className="py-3 px-3 text-center text-gray-500 text-sm"
                      >
                        No attendance records found
                      </td>
                    </tr>
                  ) : (
                    dailyAttendanceRecords.map((record) => (
                      <tr key={record.id} className="border-b border-gray-100">
                        <td className="py-2 px-3 text-sm text-gray-900">{record.date}</td>
                        <td className="py-2 px-3 text-sm text-gray-900">{record.session}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`px-2 py-1 rounded-md text-xs font-medium ${
                              record.status === "Present"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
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
        </div>
      );
    }

    if (activeTab === "performance") {
      const performance = playerInfo?.performance || {};

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 mb-3">
            {renderPlayerPhoto("w-10 h-10")}
            <div>
              <h3 className="text-xl font-bold text-slate-900">Performance Report</h3>
              <p className="text-slate-500 text-sm">Your cricket performance evaluation</p>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Player Name</p>
                <p className="text-gray-700 text-sm mt-0.5">{playerInfo?.fullName || "-"}</p>
              </div>
              {performance?.updatedAt && (
                <div className="text-right">
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="text-xs text-gray-600">
                    {new Date(performance.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg"></span>
                <p className="font-semibold text-gray-900 text-sm">Batting</p>
              </div>
              <p className="text-blue-600 text-xs font-medium">
                {performance?.batting?.status || "Not evaluated"}
              </p>
              {performance?.batting?.remarks && (
                <p className="text-gray-600 text-xs mt-1.5 leading-relaxed">
                  {performance.batting.remarks}
                </p>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg"></span>
                <p className="font-semibold text-gray-900 text-sm">Bowling</p>
              </div>
              <p className="text-blue-600 text-xs font-medium">
                {performance?.bowling?.status || "Not evaluated"}
              </p>
              {performance?.bowling?.remarks && (
                <p className="text-gray-600 text-xs mt-1.5 leading-relaxed">
                  {performance.bowling.remarks}
                </p>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg"></span>
                <p className="font-semibold text-gray-900 text-sm">Fielding</p>
              </div>
              <p className="text-blue-600 text-xs font-medium">
                {performance?.fielding?.status || "Not evaluated"}
              </p>
              {performance?.fielding?.remarks && (
                <p className="text-gray-600 text-xs mt-1.5 leading-relaxed">
                  {performance.fielding.remarks}
                </p>
              )}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg"></span>
              <p className="font-semibold text-blue-900 text-sm">Coach's Overall Remark</p>
            </div>
            {performance?.overallRemark ? (
              <p className="text-gray-700 text-sm leading-relaxed">
                {performance.overallRemark}
              </p>
            ) : (
              <p className="text-gray-500 text-sm italic">No remarks available</p>
            )}
          </div>
        </div>
      );
    }

    if (activeTab === "coach") {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-3">
            {renderPlayerPhoto("w-10 h-10")}
            <div>
              <h3 className="text-xl font-bold text-slate-900">My Coaches</h3>
              <p className="text-slate-500 text-sm">Your assigned coaching team</p>
            </div>
          </div>

          {activeAssignedCoaches.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {activeAssignedCoaches.map((coach, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xl"></span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 text-base mb-1">
                        {coach.name}
                      </h4>
                      <p className="text-blue-600 text-sm font-medium mb-2">
                        {coach.role}
                      </p>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs"></span>
                          <span className="text-gray-600 text-sm">{coach.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-400 text-xs"></span>
                          <span className="text-gray-600 text-sm">
                            Training: {coach.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-2"></div>
              <p className="text-gray-600 font-medium">No coaches assigned yet</p>
              <p className="text-gray-500 text-sm mt-1">
                Coach assignments will appear here once assigned by the academy.
              </p>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "feedback") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Give Coach Feedback</h3>
          {activeAssignedCoaches.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">
              No coaches assigned.
            </div>
          ) : (
            <div className="space-y-2">
              {activeAssignedCoaches.map((coach, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-lg"></span>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{coach.name}</p>
                      <p className="text-blue-600 text-xs font-medium">{coach.role}</p>
                    </div>
                  </div>
                  <textarea
                    placeholder="Write feedback..."
                    value={feedbackInputs[coach.email] || ""}
                    onChange={(e) =>
                      setFeedbackInputs((prev) => ({
                        ...prev,
                        [coach.email]: e.target.value,
                      }))
                    }
                    className="w-full border rounded p-2 text-sm mt-1"
                  />
                  <button
                    onClick={() => submitFeedback(coach)}
                    className="self-end bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded text-xs font-semibold mt-1"
                  >
                    Submit Feedback
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "fees") {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-3 mb-2">
            {renderPlayerPhoto("w-10 h-10")}
            <div>
              <h3 className="text-xl font-bold text-slate-900">Fee Details</h3>
              <p className="text-slate-500 text-xs">View your payment details and fee history.</p>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <div className="grid md:grid-cols-2 gap-y-2 gap-x-6 items-center">
              <div>
                <p className="text-slate-700 text-xs">Player Name</p>
                <p className="font-semibold text-slate-900 text-sm">{playerInfo?.fullName || "-"}</p>
              </div>
              <div>
                <p className="text-slate-700 text-xs">Player ID</p>
                <p className="font-semibold text-slate-900 text-sm">{playerInfo?.playerId || "-"}</p>
              </div>
              <div>
                <p className="text-slate-700 text-xs">Parent Name</p>
                <p className="font-semibold text-slate-900 text-sm">{playerInfo?.parentName || "-"}</p>
              </div>
              <div>
                <p className="text-slate-700 text-xs">Parent Phone</p>
                <p className="font-semibold text-slate-900 text-sm">{playerInfo?.parentPhone || "-"}</p>
              </div>
              <div>
                <p className="text-slate-700 text-xs">Amount</p>
                <p className="font-semibold text-slate-900 text-sm">₹{fee.amount || fee.monthlyFee || 0}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-2 mt-3">
              <div className="bg-green-50 border border-green-100 rounded p-3">
                <p className="text-slate-600 text-xs">Paid Amount</p>
                <h4 className="text-lg font-bold text-green-700 mt-1">₹{fee.paidAmount || 0}</h4>
              </div>
              <div className="bg-red-50 border border-red-100 rounded p-3">
                <p className="text-slate-600 text-xs">Due Amount</p>
                <h4 className="text-lg font-bold text-red-600 mt-1">₹{fee.dueAmount || 0}</h4>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-2 mt-3">
              <div className="bg-blue-50 border border-blue-100 rounded p-3">
                <p className="text-slate-600 text-xs">Month</p>
                <h4 className="text-lg font-bold text-blue-700 mt-1">{fee.month || "-"}</h4>
              </div>
              <div className="bg-green-50 border border-green-100 rounded p-3">
                <p className="text-slate-600 text-xs">Fee Status</p>
                <h4 className="text-lg font-bold text-green-700 mt-1">{fee.status || "Pending"}</h4>
              </div>
            </div>

            <div className="mt-3 bg-blue-50 border border-blue-100 rounded p-3">
              <p className="text-slate-600 text-xs">Last Paid On</p>
              <h4 className="text-lg font-bold text-blue-700 mt-1">{fee.lastPaidOn ? new Date(fee.lastPaidOn).toLocaleDateString("en-GB") : "-"}</h4>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <h4 className="text-base font-bold text-slate-900 mb-2">Fee History</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full min-w-[650px] text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className="py-2 px-3 text-blue-900 font-bold">Month</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Total</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Paid</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Due</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {feeHistory.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-3 px-3 text-center text-gray-500 text-xs">No fee history found.</td>
                    </tr>
                  ) : (
                    feeHistory.map((item) => (
                      <tr key={item._id} className="border-b border-gray-100">
                        <td className="py-2 px-3">{item.month || "-"}</td>
                        <td className="py-2 px-3">₹{item.totalAmount || 0}</td>
                        <td className="py-2 px-3">₹{item.paidAmount || 0}</td>
                        <td className="py-2 px-3">₹{item.dueAmount || 0}</td>
                        <td className="py-2 px-3">{item.status || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl font-semibold">
        Loading player dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="hidden lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex w-72 bg-slate-950 text-white flex-col shadow-2xl z-10">
        <div className="px-6 py-7 border-b border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-green-400">
            Cricket Academy
          </p>
          <h2 className="text-3xl font-bold mt-3">Player Panel</h2>
          <p className="text-slate-400 text-sm mt-2 leading-6">
            View attendance, coach details, performance and tournament info.
          </p>
        </div>

        <div className="flex-1 px-4 py-5 space-y-2">
          {sidebarItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-medium transition-all duration-200 ${
                activeTab === item.key
                  ? "bg-green-600 text-white shadow-lg"
                  : "text-slate-200 hover:bg-slate-900"
              }`}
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
      </aside>

      <main className="lg:ml-72 flex-1">
        <div className="p-4 md:p-6 lg:p-8">
          <div className="mb-6 rounded-[28px] bg-white border border-gray-200 shadow-sm px-4 py-5">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-2">
              Player Control Panel
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
              Player Dashboard
            </h1>
            <p className="text-gray-600 mt-2 max-w-3xl text-sm leading-6">
              Welcome, {playerInfo?.fullName || userName || "Player"}.
            </p>
          </div>

          {tournamentNotifications.length > 0 && (
            <div className="mb-4 bg-blue-50 border border-blue-100 rounded-2xl p-4">
              <p className="font-semibold text-blue-900">
                Tournament Notification
              </p>
              <p className="text-gray-700 mt-1">
                You have {tournamentNotifications.length} eligible tournament
                notification(s).
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Player Name</p>
              <h3 className="text-xl font-bold mt-1">
                {playerInfo?.fullName || "-"}
              </h3>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Attendance</p>
              <h3 className="text-xl font-bold mt-1">
                {monthlyAttendanceStats.percentage}%
              </h3>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-500">
              <p className="text-gray-500 text-sm">Role</p>
              <h3 className="text-xl font-bold mt-1">
                {playerInfo?.playerRole || "-"}
              </h3>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Eligible Tournaments</p>
              <h3 className="text-xl font-bold mt-1">{tournaments.length}</h3>
            </div>
          </div>

          <div className="bg-white rounded-[30px] border border-gray-200 shadow-sm p-4 md:p-5 min-h-[520px]">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
}

export default PlayerDashboard;