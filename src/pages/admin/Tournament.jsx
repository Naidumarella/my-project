import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../api";

function Tournament() {
  const navigate = useNavigate();

  const [tournaments, setTournaments] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    tournamentName: "",
    location: "",
    startDate: "",
    endDate: "",
    category: "",
    status: "Upcoming",
    entryFee: "",
    cashPrize: "",
    description: "",
  });

  const token = localStorage.getItem("token");

  const loadTournaments = async () => {
    try {
      const res = await fetch(apiUrl("/api/tournaments"));
      const data = await res.json();
      setTournaments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      setTournaments([]);
    }
  };

  useEffect(() => {
    const isAdminLoggedIn = localStorage.getItem("isAdminLoggedIn") === "true";
    const userRole = localStorage.getItem("userRole");
    const adminData = JSON.parse(localStorage.getItem("adminData") || "null");

    if (!isAdminLoggedIn || userRole !== "admin" || adminData?.role !== "admin") {
      navigate("/login", { replace: true });
      return;
    }

    loadTournaments();
  }, [navigate]);

  const resetForm = () => {
    setFormData({
      tournamentName: "",
      location: "",
      startDate: "",
      endDate: "",
      category: "",
      status: "Upcoming",
      entryFee: "",
      cashPrize: "",
      description: "",
    });
    setEditingId(null);
    setError("");
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    resetForm();
    setShowForm(false);
  };

  const onlyNumbers = (value) => value.replace(/\D/g, "");

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "entryFee" || name === "cashPrize") {
      setFormData((prev) => ({
        ...prev,
        [name]: onlyNumbers(value),
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const saveTournament = async () => {
    try {
      setSaving(true);
      setError("");

      const tournamentName = formData.tournamentName.trim();
      const location = formData.location.trim();
      const startDate = formData.startDate;
      const endDate = formData.endDate;
      const category = formData.category.trim();
      const status = formData.status.trim() || "Upcoming";
      const entryFee = Number(formData.entryFee || 0);
      const cashPrize = Number(formData.cashPrize || 0);
      const description = formData.description.trim();

      if (!tournamentName || !location || !startDate || !endDate || !category) {
        setError("Please fill all required fields.");
        return;
      }

      if (new Date(endDate) < new Date(startDate)) {
        setError("End date should not be before start date.");
        return;
      }

      const payload = {
        tournamentName,
        location,
        startDate,
        endDate,
        category,
        status,
        entryFee,
        cashPrize,
        description,
      };

      const url = editingId
        ? apiUrl(`/api/tournaments/admin/${editingId}`)
        : apiUrl("/api/tournaments/admin");

      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to save tournament");
        return;
      }

      await loadTournaments();
      closeForm();
    } catch (error) {
      console.log(error);
      setError("Server error");
    } finally {
      setSaving(false);
    }
  };

  const editTournament = (tournament) => {
    setEditingId(tournament._id);
    setFormData({
      tournamentName: tournament.tournamentName || "",
      location: tournament.location || "",
      startDate: tournament.startDate || "",
      endDate: tournament.endDate || "",
      category: tournament.category || "",
      status: tournament.status || "Upcoming",
      entryFee: tournament.entryFee?.toString() || "",
      cashPrize: tournament.cashPrize?.toString() || "",
      description: tournament.description || "",
    });
    setError("");
    setShowForm(true);
  };

  const deleteTournament = async (id) => {
    const ok = window.confirm("Delete this tournament?");
    if (!ok) return;

    try {
      const res = await fetch(apiUrl(`/api/tournaments/admin/${id}`), {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Delete failed");
        return;
      }

      await loadTournaments();
    } catch (error) {
      console.log(error);
      alert("Server error");
    }
  };

  const filteredTournaments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tournaments;

    return tournaments.filter((item) => {
      return (
        item.tournamentName?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.status?.toLowerCase().includes(q)
      );
    });
  }, [tournaments, search]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("isAdminLoggedIn");
    localStorage.removeItem("adminData");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    navigate("/login", { replace: true });
  };

  const totalUpcoming = tournaments.filter((item) => item.status === "Upcoming").length;
  const totalOpenOrActive = tournaments.filter((item) =>
    ["Open", "Active"].includes(item.status)
  ).length;

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="hidden lg:fixed lg:top-0 lg:left-0 lg:h-screen lg:flex w-72 bg-slate-950 text-white flex-col shadow-2xl z-10">
        <div className="px-6 py-7 border-b border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-green-400">
            Cricket Academy
          </p>
          <h2 className="text-3xl font-bold mt-3">Tournament Panel</h2>
          <p className="text-slate-400 text-sm mt-2 leading-6">
            Add, edit and manage academy tournaments.
          </p>
        </div>

        <div className="flex-1 px-4 py-5">
          <div className="rounded-2xl bg-slate-900 p-4">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Tournament Summary
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <p className="flex justify-between">
                <span className="text-slate-400">Total</span>
                <span className="font-semibold">{tournaments.length}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-400">Upcoming</span>
                <span className="font-semibold">{totalUpcoming}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-slate-400">Open</span>
                <span className="font-semibold">
                  {tournaments.filter((item) => item.status === "Open").length}
                </span>
              </p>
            </div>
          </div>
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
          <div className="mb-6 rounded-[24px] bg-white border border-gray-200 shadow-sm px-4 py-5">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-1">
              Tournament Management
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
              Tournament Dashboard
            </h1>
            <p className="text-gray-600 mt-2 max-w-3xl text-sm leading-6">
              Create and manage tournaments for players and coaches.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-green-600">
              <p className="text-gray-500 text-sm">Total Tournaments</p>
              <h3 className="text-xl font-bold mt-1">{tournaments.length}</h3>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-blue-600">
              <p className="text-gray-500 text-sm">Upcoming</p>
              <h3 className="text-xl font-bold mt-1">{totalUpcoming}</h3>
            </div>
            <div className="bg-white rounded-2xl shadow-md p-4 border-l-4 border-yellow-500">
              <p className="text-gray-500 text-sm">Open / Active</p>
              <h3 className="text-xl font-bold mt-1">{totalOpenOrActive}</h3>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-gray-200 shadow-sm p-3 md:p-4 min-h-[320px]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
              <h3 className="text-xl font-bold text-slate-900">Tournaments</h3>

              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                <input
                  type="text"
                  placeholder="Search by name, location, category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border border-gray-300 rounded-xl px-3 py-2 w-full md:w-[260px] text-sm outline-none focus:border-green-600"
                />
                <button
                  onClick={openAddForm}
                  className="bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-semibold text-sm"
                >
                  Add Tournament
                </button>
              </div>
            </div>

            {filteredTournaments.length === 0 ? (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-600 text-center">
                No tournaments found.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTournaments.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-base break-words">
                        {item.tournamentName}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-600">
                        <span>Venue: {item.location}</span>
                        <span>
                          Date: {item.startDate} to {item.endDate}
                        </span>
                        <span>Category: {item.category}</span>
                        <span>
                          Status:{" "}
                          <span
                            className={`font-semibold ${
                              item.status === "Open" ? "text-green-700" : "text-gray-700"
                            }`}
                          >
                            {item.status}
                          </span>
                        </span>
                        <span>Entry Fee: ₹{item.entryFee || 0}</span>
                        <span>Cash Prize: ₹{item.cashPrize || 0}</span>
                        <span>Eligible: {item.eligiblePlayers?.length || 0}</span>
                      </div>
                      <div className="text-xs text-gray-700 max-w-xs mt-1">
                        {item.description || "No description available."}
                      </div>
                    </div>

                    <div className="flex flex-row gap-2 md:gap-3 mt-2 md:mt-0">
                      <button
                        onClick={() => editTournament(item)}
                        className="bg-blue-700 hover:bg-blue-600 text-white px-3 py-1.5 rounded font-medium text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteTournament(item._id)}
                        className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded font-medium text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white w-full max-w-2xl rounded-[24px] shadow-2xl border border-gray-200 p-4 md:p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-green-700 mb-1">
                  Tournament Form
                </p>
                <h2 className="text-2xl font-bold text-slate-900">
                  {editingId ? "Edit Tournament" : "Add Tournament"}
                </h2>
              </div>

              <button
                onClick={closeForm}
                className="w-10 h-10 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100 text-xl font-bold"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tournament Name
                </label>
                <input
                  type="text"
                  name="tournamentName"
                  value={formData.tournamentName}
                  onChange={handleChange}
                  placeholder="Enter tournament name"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Enter location"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="Enter category"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Open">Open</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entry Fee
                </label>
                <input
                  type="text"
                  name="entryFee"
                  value={formData.entryFee}
                  onChange={handleChange}
                  placeholder="Enter entry fee"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cash Prize
                </label>
                <input
                  type="text"
                  name="cashPrize"
                  value={formData.cashPrize}
                  onChange={handleChange}
                  placeholder="Enter cash prize"
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="Enter description"
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm outline-none focus:border-green-600 resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">
              <button
                onClick={closeForm}
                className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={saveTournament}
                disabled={saving}
                className="bg-green-700 hover:bg-green-600 text-white px-5 py-2 rounded-xl font-semibold disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Tournament"
                  : "Save Tournament"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tournament;