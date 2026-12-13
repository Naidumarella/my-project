import { useEffect, useState } from "react";
import { apiUrl } from "../../api";

const COLOR_OPTIONS = [
  "from-green-500 to-green-700",
  "from-blue-500 to-blue-700",
  "from-orange-400 to-orange-600",
  "from-purple-500 to-purple-700",
  "from-red-500 to-red-700",
  "from-cyan-500 to-cyan-700",
  "from-pink-500 to-pink-700",
  "from-indigo-500 to-indigo-700",
];

function Coaches() {
  const [selectedCoach, setSelectedCoach] = useState(null);
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCoaches = async () => {
      try {
        const res = await fetch(apiUrl("/api/users/coaches"));
        const data = await res.json();

        if (!res.ok) {
          console.log("Coach fetch failed:", data.message);
          setCoaches([]);
          return;
        }

        const formattedCoaches = Array.isArray(data)
          ? data.map((coach, index) => ({
              _id: coach._id,
              name: coach.fullName || "Coach",
              email: coach.email || "",
              role: coach.coachRole || coach.role || "Coach",
              time: coach.time || "Timing not available",
              exp: coach.exp || "5+ Years Experience",
              color: COLOR_OPTIONS[index % COLOR_OPTIONS.length],
              specialization:
                coach.specialization ||
                "Professional cricket coaching and player development",
              achievements:
                coach.achievements ||
                "Guiding academy players with structured training",
              phone: coach.phone || "Not available",
            }))
          : [];

        setCoaches(formattedCoaches);
      } catch (error) {
        console.log("Fetch error:", error);
        setCoaches([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCoaches();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xl font-semibold">
        Loading coaches...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-100 to-white py-14 px-6 md:px-10">
      <div className="max-w-7xl mx-auto text-center mb-14">
        <p className="text-green-700 font-semibold tracking-wide uppercase text-sm mb-3">
          Meet Our Experts
        </p>

        <h2 className="text-4xl md:text-5xl font-bold text-gray-900">
          Our Coaches
        </h2>

        <p className="text-gray-600 mt-4 max-w-3xl mx-auto text-base md:text-lg">
          Learn from experienced cricket professionals who guide players in
          batting, bowling, fielding, fitness, and match preparation.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid md:grid-cols-2 xl:grid-cols-3 gap-8">
        {coaches.length > 0 ? (
          coaches.map((coach) => (
            <div
              key={coach._id}
              className="group bg-white rounded-3xl shadow-md hover:shadow-2xl transition duration-300 overflow-hidden border border-gray-100"
            >
              <div className={`h-2 bg-gradient-to-r ${coach.color}`}></div>

              <div className="p-7">
                <div
                  className={`w-20 h-20 rounded-2xl bg-gradient-to-r ${coach.color} text-white flex items-center justify-center text-3xl font-bold shadow-lg mb-6 group-hover:scale-105 transition`}
                >
                  {coach.name?.charAt(0) || "C"}
                </div>

                <h3 className="text-3xl font-bold text-gray-900 leading-tight">
                  {coach.name}
                </h3>

                <p className="text-green-700 font-semibold mt-2 text-lg">
                  {coach.role}
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-full text-sm font-medium">
                    ⭐ {coach.exp}
                  </span>

                  <span className="bg-blue-50 text-blue-700 border border-blue-200 px-4 py-2 rounded-full text-sm font-medium">
                    ⏰ {coach.time}
                  </span>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="bg-gray-50 rounded-2xl p-4 border">
                    <p className="text-sm text-gray-500 font-medium mb-1">
                      Specialization
                    </p>
                    <p className="text-gray-700">{coach.specialization}</p>
                  </div>

                  <div className="bg-gray-50 rounded-2xl p-4 border">
                    <p className="text-sm text-gray-500 font-medium mb-1">
                      Achievement
                    </p>
                    <p className="text-gray-700">{coach.achievements}</p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCoach(coach)}
                  className="mt-7 w-full bg-green-700 hover:bg-green-600 text-white py-3.5 rounded-2xl font-semibold text-lg transition"
                >
                  View Profile
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="col-span-full text-center text-gray-500 text-lg">
            No coaches available.
          </p>
        )}
      </div>

      {selectedCoach && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4 z-50">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden relative">
            <button
              onClick={() => setSelectedCoach(null)}
              className="absolute top-4 right-5 text-gray-500 hover:text-black text-3xl z-10"
            >
              ×
            </button>

            <div className={`h-3 bg-gradient-to-r ${selectedCoach.color}`}></div>

            <div className="p-8 md:p-10">
              <div className="flex flex-col md:flex-row md:items-center gap-6 mb-8">
                <div
                  className={`w-24 h-24 rounded-3xl bg-gradient-to-r ${selectedCoach.color} text-white flex items-center justify-center text-4xl font-bold shadow-lg`}
                >
                  {selectedCoach.name?.charAt(0) || "C"}
                </div>

                <div>
                  <h3 className="text-3xl md:text-4xl font-bold text-gray-900">
                    {selectedCoach.name}
                  </h3>
                  <p className="text-green-700 font-semibold text-lg mt-2">
                    {selectedCoach.role}
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="bg-gray-50 rounded-2xl p-5 border">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Experience
                  </p>
                  <p className="text-gray-800">{selectedCoach.exp}</p>
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Training Time
                  </p>
                  <p className="text-gray-800">{selectedCoach.time}</p>
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border md:col-span-2">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Specialization
                  </p>
                  <p className="text-gray-800">{selectedCoach.specialization}</p>
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border md:col-span-2">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Achievement
                  </p>
                  <p className="text-gray-800">{selectedCoach.achievements}</p>
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Phone
                  </p>
                  <p className="text-gray-800">{selectedCoach.phone}</p>
                </div>

                <div className="bg-gray-50 rounded-2xl p-5 border">
                  <p className="text-sm text-gray-500 font-semibold mb-2">
                    Email
                  </p>
                  <p className="text-gray-800 break-all">{selectedCoach.email}</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedCoach(null)}
                className="mt-8 w-full bg-green-700 hover:bg-green-600 text-white py-3.5 rounded-2xl font-semibold text-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Coaches;