import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface PlayersManagerProps {
  teamId: Id<"teams">;
  teamName?: string;
}

export function PlayersManager({ teamId, teamName }: PlayersManagerProps) {
  const players = useQuery(api.players.getTeamPlayers, { teamId }) || [];
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const addPlayer = useMutation(api.players.addPlayer);
  const togglePlayerStatus = useMutation(api.players.togglePlayerStatus);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await addPlayer({
        name: name.trim(),
        email: email.trim() || undefined,
        teamId,
      });
      toast.success("Player added successfully!");
      setName("");
      setEmail("");
      setIsAddingPlayer(false);
    } catch (error) {
      toast.error("Failed to add player");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (playerId: Id<"players">) => {
    try {
      await togglePlayerStatus({ playerId });
      toast.success("Player status updated");
    } catch (error) {
      toast.error("Failed to update player status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Team Players</h2>
          {!isAddingPlayer && (
            <button
              onClick={() => setIsAddingPlayer(true)}
              className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors"
            >
              Add Player
            </button>
          )}
        </div>

        {isAddingPlayer && (
          <div className="border rounded-lg p-4 mb-4 bg-gray-50">
            <h3 className="font-semibold mb-3">
              Add New Player{teamName ? ` to ${teamName}` : ""}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Player Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                  placeholder="Enter player name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                  placeholder="Enter email address"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !name.trim()}
                  className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Adding..." : "Add Player"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingPlayer(false)}
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {players.length === 0 ? (
          <p className="text-secondary">No players added yet.</p>
        ) : (
          <div className="space-y-3">
            {players.map((player) => (
              <div
                key={player._id}
                className={`border rounded-lg p-4 flex justify-between items-center ${
                  player.isActive ? "border-gray-200" : "border-gray-300 bg-gray-50"
                }`}
              >
                <div>
                  <h3 className={`font-semibold ${!player.isActive ? "text-gray-500" : ""}`}>
                    {player.name}
                  </h3>
                  {player.email && (
                    <p className={`text-sm ${!player.isActive ? "text-gray-400" : "text-secondary"}`}>
                      {player.email}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    player.isActive 
                      ? "bg-green-100 text-green-800" 
                      : "bg-gray-100 text-gray-600"
                  }`}>
                    {player.isActive ? "Active" : "Inactive"}
                  </span>
                  <button
                    onClick={() => handleToggleStatus(player._id)}
                    className="text-sm text-primary hover:text-primary-hover"
                  >
                    {player.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
