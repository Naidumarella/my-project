import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";

const DEFAULT_FEE_INFO = {
  monthlyFee: 2500,
  paid: false,
  paidAmount: 0,
  dueAmount: 2500,
  status: "Pending",
  month: "",
  lastPaidOn: "",
  nextDueDate: "",
  amount: 2500,
};

function ParentDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("attendance");
  const [parentInfo, setParentInfo] = useState(null);
  const [linkedChild, setLinkedChild] = useState(null);
  const [playerAttendanceRecords, setPlayerAttendanceRecords] = useState([]);
  const [feeHistory, setFeeHistory] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [tournamentNotifications, setTournamentNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [paymentMobile, setPaymentMobile] = useState("");
  const [paymentEmail, setPaymentEmail] = useState("");

  // NEW UPDATE STATES
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profilePreview, setProfilePreview] = useState("");
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    relation: "",
    profileImage: "",
  });

  const userName = localStorage.getItem("userName");

  const normalizeEmail = (value = "") => value.toLowerCase().trim();
  const normalizePhone = (value = "") => value.toString().trim();
  const normalizePlayerId = (value = "") => value.toUpperCase().trim();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("parentData");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");

    if (!token || userRole !== "parent") {
      navigate("/login", { replace: true });
      return;
    }

    const fetchParentAndChild = async () => {
      try {
        const [profileRes, playersRes, attendanceRes, tournamentRes] =
          await Promise.all([
            fetch(apiUrl("/api/users/me"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(apiUrl("/api/users/players"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(apiUrl("/api/users/player-attendance"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(apiUrl("/api/tournaments/parent"), {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);

        const profileData = await profileRes.json();
        const playersData = await playersRes.json();
        const attendanceData = await attendanceRes.json();
        const tournamentData = await tournamentRes.json();

        if (!profileRes.ok) {
          navigate("/login", { replace: true });
          return;
        }

        setParentInfo(profileData);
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

        localStorage.setItem("parentData", JSON.stringify(profileData));

        if (Array.isArray(playersData)) {
          const child = playersData.find(
            (player) =>
              player.role === "player" &&
              (normalizePlayerId(player.playerId) ===
                normalizePlayerId(profileData.childPlayerId) ||
                normalizeEmail(player.parentEmail) ===
                  normalizeEmail(profileData.email) ||
                normalizePhone(player.parentPhone) ===
                  normalizePhone(profileData.phone))
          );

          setLinkedChild(child || null);

          if (child) {
            setPaymentMobile(child.parentPhone || profileData.phone || "");
            setPaymentEmail(child.parentEmail || profileData.email || "");

            const feeHistoryRes = await fetch(
              apiUrl(`/api/users/fee-history?playerId=${child.playerId}`),
              {
                headers: { Authorization: `Bearer ${token}` },
              }
            );

            const feeHistoryData = await feeHistoryRes.json();
            setFeeHistory(Array.isArray(feeHistoryData) ? feeHistoryData : []);
          } else {
            setPaymentMobile(profileData.phone || "");
            setPaymentEmail(profileData.email || "");
          }
        }
      } catch (error) {
        console.log(error);
        navigate("/login", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchParentAndChild();
  }, [navigate]);

  // NEW UPDATE: edit form fill
  useEffect(() => {
    if (parentInfo) {
      setEditForm({
        fullName: parentInfo.fullName || "",
        email: parentInfo.email || "",
        phone: parentInfo.phone || "",
        relation: parentInfo.relation || "",
        profileImage: parentInfo.profileImage || "",
      });
    }
  }, [parentInfo]);

  const liveAttendanceStats = useMemo(() => {
    if (!linkedChild?.attendance) {
      return { present: 0, absent: 0, total: 0, percentage: 0 };
    }
    return linkedChild.attendance;
  }, [linkedChild]);

  const feeInfo = linkedChild?.fee || DEFAULT_FEE_INFO;

 const isFeePaidAndNotDue = useMemo(() => {
  const paidStatus = (feeInfo.status || "").toLowerCase() === "paid";
  const amountSettled =
    Number(feeInfo.dueAmount || 0) <= 0 ||
    Number(feeInfo.paidAmount || 0) >=
      Number(feeInfo.amount || feeInfo.monthlyFee || 0);

  if (!feeInfo?.nextDueDate) return false;

  const nextDue = new Date(feeInfo.nextDueDate);
  if (Number.isNaN(nextDue.getTime())) return false;

  return paidStatus && amountSettled && new Date() < nextDue;
}, [feeInfo]);

  const dailyAttendanceRecords = useMemo(() => {
    if (!linkedChild?.playerId) return [];

    return playerAttendanceRecords
      .filter((item) => item.playerId === linkedChild.playerId)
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
  }, [playerAttendanceRecords, linkedChild]);

  const payFee = async () => {
    if (!linkedChild?.playerId) {
      alert("Child record not found");
      return;
    }

if (isFeePaidAndNotDue) {
  alert("Fee already paid. Next payment is not due yet.");
  return;
}

    const token = localStorage.getItem("token");

    try {
      const res = await fetch(
        apiUrl(`/api/users/parent/pay-fee/${linkedChild.playerId}`),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            paymentMobile,
            paymentEmail,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Payment failed");
        return;
      }

      alert("Fee paid successfully ✅");
      window.location.reload();
    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  // NEW UPDATE FUNCTIONS
  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleParentImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    setProfilePreview(imageUrl);

    setEditForm((prev) => ({
      ...prev,
      profileImage: imageUrl,
    }));
  };

  const handleSaveProfile = () => {
    const updatedParent = {
      ...parentInfo,
      fullName: editForm.fullName,
      email: editForm.email,
      phone: editForm.phone,
      relation: editForm.relation,
      profileImage: profilePreview || parentInfo?.profileImage || "",
    };

    setParentInfo(updatedParent);
    localStorage.setItem("parentData", JSON.stringify(updatedParent));
    setEditProfileOpen(false);
  };

  const getParentImage = () => {
    if (profilePreview) return profilePreview;

    if (parentInfo?.profileImage) {
      if (
        parentInfo.profileImage.startsWith("http://") ||
        parentInfo.profileImage.startsWith("https://") ||
        parentInfo.profileImage.startsWith("blob:")
      ) {
        return parentInfo.profileImage;
      }
      return apiUrl(parentInfo.profileImage);
    }

    return "";
  };

  const sidebarItems = [
    { key: "profile", label: "My Profile", icon: "" },
    { key: "attendance", label: "Attendance", icon: "" },
    { key: "fees", label: "Fees", icon: "" },
    { key: "coach", label: "Coach Info", icon: "" },
    { key: "performance", label: "Performance", icon: "" },
    { key: "tournaments", label: "Tournaments", icon: "" },
  ];

  const renderContent = () => {
    if (activeTab === "tournaments") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Child Tournament Notifications</h3>
          {tournamentNotifications.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">No child tournament notifications available.</div>
          ) : (
            <div className="space-y-2">
              {tournamentNotifications.map((note) => (
                <div key={note._id} className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1"><span className="font-semibold text-slate-900 text-base">{note.title}</span><span className={`px-2 py-0.5 rounded text-xs font-semibold ${note.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>{note.status}</span></div>
                  <p className="text-gray-700 text-xs">{note.message}</p>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-600"><span>Date: {note.startDate} to {note.endDate}</span></div>
                </div>
              ))}
            </div>
          )}
          <h3 className="text-xl font-bold mt-4 mb-2">Child Eligible Tournaments</h3>
          {tournaments.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">No eligible tournaments available for your child.</div>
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
                    <div className="text-xs text-gray-700 max-w-xs mt-1">{item.description || "No description available."}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "profile") {
      return (
        <div>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              {getParentImage() ? (
                <img
                  src={getParentImage()}
                  alt="Parent"
                  className="w-16 h-16 rounded-2xl object-cover border border-gray-200 shadow-sm"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-green-100 text-green-700 font-bold text-2xl flex items-center justify-center border border-green-200 shadow-sm">
                  {(parentInfo?.fullName || "P").charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h3 className="text-2xl font-bold">My Profile</h3>
                <p className="text-gray-500 mt-1">
                  View and update your basic profile details.
                </p>
              </div>
            </div>

            <button
              onClick={() => setEditProfileOpen((prev) => !prev)}
              className="bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-2xl font-semibold shadow-sm"
            >
              {editProfileOpen ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          {editProfileOpen && (
            <div className="bg-green-50 border border-green-100 rounded-2xl p-5 mb-6">
              <h4 className="text-lg font-bold text-slate-900 mb-4">
                Edit Parent Profile
              </h4>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={editForm.fullName}
                    onChange={handleEditInputChange}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-200"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-2">
                    Relation
                  </label>
                  <input
                    type="text"
                    name="relation"
                    value={editForm.relation}
                    onChange={handleEditInputChange}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-200"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={editForm.email}
                    onChange={handleEditInputChange}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-200"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-2">
                    Phone
                  </label>
                  <input
                    type="text"
                    name="phone"
                    value={editForm.phone}
                    onChange={handleEditInputChange}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-600 mb-2">
                    Profile Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleParentImageChange}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-green-200 bg-white"
                  />
                </div>
              </div>

              <div className="mt-4">
                <button
                  onClick={handleSaveProfile}
                  className="bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-2xl font-semibold shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Parent Name</p>
              <h4 className="text-xl font-bold mt-1">
                {parentInfo?.fullName || "-"}
              </h4>
            </div>

            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Child Name</p>
              <h4 className="text-xl font-bold mt-1">
                {linkedChild?.fullName || parentInfo?.childName || "-"}
              </h4>
            </div>

            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Email</p>
              <h4 className="text-xl font-bold mt-1">
                {parentInfo?.email || "-"}
              </h4>
            </div>

            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Phone</p>
              <h4 className="text-xl font-bold mt-1">
                {parentInfo?.phone || "-"}
              </h4>
            </div>

            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Relation</p>
              <h4 className="text-xl font-bold mt-1">
                {parentInfo?.relation || "-"}
              </h4>
            </div>

            <div className="bg-white border rounded-2xl p-4">
              <p className="text-gray-500 text-sm">Child Player ID</p>
              <h4 className="text-xl font-bold mt-1">
                {linkedChild?.playerId || parentInfo?.childPlayerId || "-"}
              </h4>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === "attendance") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Attendance Details</h3>
          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-gray-600 text-xs font-medium">Present</p>
              <h4 className="text-2xl font-bold text-green-700 mt-1">{liveAttendanceStats.present}</h4>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-gray-600 text-xs font-medium">Absent</p>
              <h4 className="text-2xl font-bold text-red-600 mt-1">{liveAttendanceStats.absent}</h4>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-gray-600 text-xs font-medium">Attendance %</p>
              <h4 className="text-2xl font-bold text-blue-700 mt-1">{liveAttendanceStats.percentage}%</h4>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <h4 className="text-base font-bold mb-2 text-slate-900">Attendance Summary</h4>
            <div className="grid md:grid-cols-2 gap-2">
              <div className="text-xs text-gray-600">Child Name: <span className="font-semibold text-gray-900">{linkedChild?.fullName || "-"}</span></div>
              <div className="text-xs text-gray-600">Total Days: <span className="font-semibold text-gray-900">{liveAttendanceStats.total || 0}</span></div>
              <div className="text-xs text-gray-600">Present: <span className="font-semibold text-gray-900">{liveAttendanceStats.present || 0}</span></div>
              <div className="text-xs text-gray-600">Absent: <span className="font-semibold text-gray-900">{liveAttendanceStats.absent || 0}</span></div>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <h4 className="text-base font-bold text-slate-900 mb-2">Daily Attendance Records</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full min-w-[650px] text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className="py-2 px-3 text-blue-900 font-bold">Date</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Session</th>
                    <th className="py-2 px-3 text-blue-900 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyAttendanceRecords.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="py-3 px-3 text-center text-gray-500 text-xs">No daily attendance records found.</td>
                    </tr>
                  ) : (
                    dailyAttendanceRecords.map((record) => (
                      <tr key={record.id} className="border-b border-gray-100">
                        <td className="py-2 px-3">{record.date}</td>
                        <td className="py-2 px-3">{record.session}</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-1 rounded-md text-xs font-medium ${record.status === "Present" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{record.status}</span>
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

    if (activeTab === "fees") {
  return (
    <div className="space-y-3">
      <h3 className="text-xl font-bold mb-2">Fee Details</h3>
      <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
        {isFeePaidAndNotDue && (
          <div className="mb-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
            Fee already paid. Next payment is not due yet.
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-y-2 gap-x-6 items-center">
          <div>
            <p className="text-slate-700 text-xs">Child Name</p>
            <p className="font-semibold text-slate-900 text-sm">
              {linkedChild?.fullName || "-"}
            </p>
          </div>

          <div>
            <p className="text-slate-700 text-xs">Parent / Payee Name</p>
            <p className="font-semibold text-slate-900 text-sm">
              {parentInfo?.fullName || "-"}
            </p>
          </div>

          <div>
            <p className="text-slate-700 text-xs">Phone Number</p>
            <p className="font-semibold text-slate-900 text-sm">
              {paymentMobile || parentInfo?.phone || "-"}
            </p>
          </div>

          <div>
            <p className="text-slate-700 text-xs">Amount</p>
            <p className="font-semibold text-slate-900 text-sm">
              ₹{feeInfo.amount || feeInfo.monthlyFee || 0}
            </p>
          </div>

          <div>
            <p className="text-slate-700 text-xs">Payment Mobile Number</p>
            <input
              type="text"
              value={paymentMobile}
              onChange={(e) => setPaymentMobile(e.target.value)}
              disabled={isFeePaidAndNotDue}
              className={`w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-200 ${
                isFeePaidAndNotDue ? "bg-gray-100 cursor-not-allowed" : ""
              }`}
              placeholder="Enter payment mobile number"
            />
          </div>

          <div>
            <p className="text-slate-700 text-xs">Payment Email</p>
            <input
              type="email"
              value={paymentEmail}
              onChange={(e) => setPaymentEmail(e.target.value)}
              disabled={isFeePaidAndNotDue}
              className={`w-full border border-gray-300 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-200 ${
                isFeePaidAndNotDue ? "bg-gray-100 cursor-not-allowed" : ""
              }`}
              placeholder="Enter payment email"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-2 mt-3">
          <div className="bg-green-50 border border-green-100 rounded p-3">
            <p className="text-slate-600 text-xs">Paid Amount</p>
            <h4 className="text-lg font-bold text-green-700 mt-1">
              ₹{feeInfo.paidAmount || 0}
            </h4>
          </div>

          <div className="bg-red-50 border border-red-100 rounded p-3">
            <p className="text-slate-600 text-xs">Due Amount</p>
            <h4 className="text-lg font-bold text-red-600 mt-1">
              ₹{feeInfo.dueAmount || 0}
            </h4>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-2 mt-3">
          <div className="bg-blue-50 border border-blue-100 rounded p-3">
            <p className="text-slate-600 text-xs">Month</p>
            <h4 className="text-lg font-bold text-blue-700 mt-1">
              {feeInfo.month || "-"}
            </h4>
          </div>

          <div className="bg-green-50 border border-green-100 rounded p-3">
            <p className="text-slate-600 text-xs">Fee Status</p>
            <h4 className="text-lg font-bold text-green-700 mt-1">
              {feeInfo.status || "Pending"}
            </h4>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-2 mt-3">
          <div className="bg-blue-50 border border-blue-100 rounded p-3">
            <p className="text-slate-600 text-xs">Last Paid On</p>
            <h4 className="text-lg font-bold text-blue-700 mt-1">
              {feeInfo.lastPaidOn
                ? new Date(feeInfo.lastPaidOn).toLocaleDateString("en-GB")
                : "-"}
            </h4>
          </div>

          <div className="bg-yellow-50 border border-yellow-100 rounded p-3">
            <p className="text-slate-600 text-xs">Next Due Date</p>
            <h4 className="text-lg font-bold text-yellow-700 mt-1">
              {feeInfo.nextDueDate
                ? new Date(feeInfo.nextDueDate).toLocaleDateString("en-GB")
                : "-"}
            </h4>
          </div>
        </div>

        <div className="flex justify-center md:justify-end mt-3">
          <button
            onClick={payFee}
            disabled={isFeePaidAndNotDue}
            className={`px-5 py-2 rounded-xl font-semibold shadow text-xs md:text-sm ${
              isFeePaidAndNotDue
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-500 text-white"
            }`}
          >
            {isFeePaidAndNotDue ? "Already Paid" : "Pay Now"}
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
        <h4 className="text-base font-bold text-slate-900 mb-2">Fee History</h4>
        <div className="overflow-x-auto">
          <table className="min-w-full min-w-[850px] text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="py-2 px-3 text-blue-900 font-bold">Month</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Total</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Paid</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Due</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Status</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Paid On</th>
                <th className="py-2 px-3 text-blue-900 font-bold">Next Due Date</th>
              </tr>
            </thead>
            <tbody>
              {feeHistory.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-3 px-3 text-center text-gray-500 text-xs">
                    No fee history found.
                  </td>
                </tr>
              ) : (
                feeHistory.map((item) => (
                  <tr key={item._id} className="border-b border-gray-100">
                    <td className="py-2 px-3">{item.month || "-"}</td>
                    <td className="py-2 px-3">₹{item.totalAmount || 0}</td>
                    <td className="py-2 px-3">₹{item.paidAmount || 0}</td>
                    <td className="py-2 px-3">₹{item.dueAmount || 0}</td>
                    <td className="py-2 px-3">{item.status || "-"}</td>
                    <td className="py-2 px-3">
                      {item.paidOn
                        ? new Date(item.paidOn).toLocaleDateString("en-GB")
                        : "-"}
                    </td>
                    <td className="py-2 px-3">
                      {item.nextDueDate
                        ? new Date(item.nextDueDate).toLocaleDateString("en-GB")
                        : "-"}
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
    if (activeTab === "coach") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Coach Information</h3>
          {linkedChild?.assignedCoachDetails?.length ? (
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-1">
              {linkedChild.assignedCoachDetails.map((coach, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg p-3 flex items-start gap-3 shadow-sm">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0"><span className="text-lg"></span></div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm mb-1">{coach.name}</h4>
                    <p className="text-blue-600 text-xs font-medium mb-1">{coach.role}</p>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2"><span className="text-gray-400 text-xs"></span><span className="text-gray-600 text-xs">{coach.email}</span></div>
                      <div className="flex items-center gap-2"><span className="text-gray-400 text-xs"></span><span className="text-gray-600 text-xs">Training: {coach.time}</span></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
              <div className="text-3xl mb-1"></div>
              <p className="text-gray-600 font-medium">No coach info available.</p>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "performance") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Performance Report</h3>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
            <div className="flex items-center gap-2 mb-2"><span className="text-lg"></span><p className="font-semibold text-gray-900 text-sm">Child Name</p></div>
            <p className="text-gray-700 text-xs">{linkedChild?.fullName || parentInfo?.childName || "-"}</p>
          </div>
          <div className="grid md:grid-cols-3 gap-2">
            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-1"><span className="text-lg"></span><p className="font-semibold text-gray-900 text-xs">Batting</p></div>
              <p className="text-blue-600 text-xs font-medium">{linkedChild?.performance?.batting?.status || "Not evaluated"}</p>
              {linkedChild?.performance?.batting?.remarks && (<p className="text-gray-600 text-xs mt-1 leading-relaxed">{linkedChild.performance.batting.remarks}</p>)}
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-1"><span className="text-lg"></span><p className="font-semibold text-gray-900 text-xs">Bowling</p></div>
              <p className="text-blue-600 text-xs font-medium">{linkedChild?.performance?.bowling?.status || "Not evaluated"}</p>
              {linkedChild?.performance?.bowling?.remarks && (<p className="text-gray-600 text-xs mt-1 leading-relaxed">{linkedChild.performance.bowling.remarks}</p>)}
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className="flex items-center gap-2 mb-1"><span className="text-lg"></span><p className="font-semibold text-gray-900 text-xs">Fielding</p></div>
              <p className="text-blue-600 text-xs font-medium">{linkedChild?.performance?.fielding?.status || "Not evaluated"}</p>
              {linkedChild?.performance?.fielding?.remarks && (<p className="text-gray-600 text-xs mt-1 leading-relaxed">{linkedChild.performance.fielding.remarks}</p>)}
            </div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-sm">
            <div className="flex items-center gap-2 mb-1"><span className="text-lg"></span><p className="font-semibold text-blue-900 text-xs">Coach's Overall Remark</p></div>
            {linkedChild?.performance?.overallRemark ? (<p className="text-gray-700 text-xs leading-relaxed">{linkedChild.performance.overallRemark}</p>) : (<p className="text-gray-500 text-xs italic">No remarks available</p>)}
          </div>
        </div>
      );
    }

    if (activeTab === "tournaments") {
      return (
        <div className="space-y-3">
          <h3 className="text-xl font-bold mb-2">Child Tournament Notifications</h3>
          {tournamentNotifications.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">No child tournament notifications available.</div>
          ) : (
            <div className="space-y-2">
              {tournamentNotifications.map((note) => (
                <div key={note._id} className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1"><span className="font-semibold text-slate-900 text-base">{note.title}</span><span className={`px-2 py-0.5 rounded text-xs font-semibold ${note.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>{note.status}</span></div>
                  <p className="text-gray-700 text-xs">{note.message}</p>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-600"><span>Date: {note.startDate} to {note.endDate}</span></div>
                </div>
              ))}
            </div>
          )}
          <h3 className="text-xl font-bold mt-4 mb-2">Child Eligible Tournaments</h3>
          {tournaments.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-600 text-center">No eligible tournaments available for your child.</div>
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
                    <div className="text-xs text-gray-700 max-w-xs mt-1">{item.description || "No description available."}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl font-semibold">
        Loading parent dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="hidden lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex w-72 bg-slate-950 text-white flex-col shadow-2xl z-10">
        <div className="px-6 py-7 border-b border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-green-400">Cricket Academy</p>
          <h2 className="text-3xl font-bold mt-3">Parent Panel</h2>
          <p className="text-slate-400 text-sm mt-2 leading-6">View child attendance, fee details and coach information.</p>
        </div>
        <div className="flex-1 px-4 py-5 space-y-2">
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
          <button onClick={handleLogout} className="w-full bg-red-600 hover:bg-red-500 text-white px-5 py-3 rounded-2xl font-semibold">Logout</button>
        </div>
      </aside>
      <main className="lg:ml-72 flex-1">
        <div className="p-4 md:p-6 lg:p-8">
          <div className="mb-6 rounded-[24px] bg-white border border-gray-200 shadow-sm px-4 py-5">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-1">Parent Control Panel</p>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">Parent Dashboard</h1>
            <p className="text-gray-600 mt-2 max-w-3xl text-sm leading-6">Welcome, {parentInfo?.fullName || userName || "Parent"}.</p>
          </div>
          {tournamentNotifications.length > 0 && (
            <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 border border-yellow-200 rounded-xl p-4 flex items-start gap-3 shadow-sm">
              <span className="text-2xl mt-0.5">🏆</span>
              <div>
                <p className="font-semibold text-yellow-900">Child Tournament Notification</p>
                <p className="text-gray-700 mt-1 text-sm">Your child has {tournamentNotifications.length} eligible tournament notification(s).</p>
              </div>
            </div>
          )}
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Child Name</p>
              <h3 className="text-xl font-bold mt-1">{linkedChild?.fullName || parentInfo?.childName || "-"}</h3>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Attendance</p>
              <h3 className="text-xl font-bold mt-1">{liveAttendanceStats.percentage}%</h3>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-yellow-500">
              <p className="text-gray-500 text-sm">Relation</p>
              <h3 className="text-xl font-bold mt-1">{parentInfo?.relation || "-"}</h3>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-purple-600">
              <p className="text-gray-500 text-sm">Eligible Tournaments</p>
              <h3 className="text-xl font-bold mt-1">{tournaments.length}</h3>
            </div>
          </div>
          <div className="bg-white rounded-[20px] border border-gray-200 shadow-sm p-4 md:p-5 min-h-[320px]">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
}

export default ParentDashboard;