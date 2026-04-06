import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id, Doc } from "../../convex/_generated/dataModel";
import { CreateSeasonForm } from "./CreateSeasonForm";
import { EditSeasonForm } from "./EditSeasonForm";
import { PlayersManager } from "./PlayersManager";
import { FeeTracker } from "./FeeTracker";
import { APAPayments } from "./APAPayments";
import { toast } from "sonner";

interface TeamViewProps {
  teamId: Id<"teams">;
  onBack: () => void;
}

function SeasonSelector({
  seasons,
  selectedId,
  onChange,
}: {
  seasons: Doc<"seasons">[];
  selectedId: Id<"seasons"> | null;
  onChange: (id: Id<"seasons">) => void;
}) {
  if (seasons.length === 0) return null;
  return (
    <div className="bg-white rounded-lg border shadow-sm p-4 flex items-center gap-3">
      <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Season:</label>
      <select
        value={selectedId ?? ""}
        onChange={(e) => onChange(e.target.value as Id<"seasons">)}
        className="px-3 py-1.5 border rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
      >
        {seasons.map((s) => (
          <option key={s._id} value={s._id}>
            {s.name}{s.isActive ? " (Active)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TeamView({ teamId, onBack }: TeamViewProps) {
  const team = useQuery(api.teams.getTeam, { teamId });
  const seasons = useQuery(api.seasons.getTeamSeasons, { teamId }) || [];
  const activeSeason = useQuery(api.seasons.getActiveSeason, { teamId });
  const [activeTab, setActiveTab] = useState<"overview" | "players" | "fees" | "apa">("overview");
  const [editingSeason, setEditingSeason] = useState<Doc<"seasons"> | null>(null);
  const [selectedFeeSeasonId, setSelectedFeeSeasonId] = useState<Id<"seasons"> | null>(null);
  const [selectedApaSeasonId, setSelectedApaSeasonId] = useState<Id<"seasons"> | null>(null);

  const toggleSeasonActive = useMutation(api.seasons.toggleSeasonActive);

  if (!team) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Default to active season if no explicit selection
  const effectiveFeeSeasonId = selectedFeeSeasonId ?? activeSeason?._id ?? seasons[0]?._id ?? null;
  const effectiveApaSeasonId = selectedApaSeasonId ?? activeSeason?._id ?? seasons[0]?._id ?? null;
  const feeSeason = seasons.find((s) => s._id === effectiveFeeSeasonId) ?? null;
  const apaSeason = seasons.find((s) => s._id === effectiveApaSeasonId) ?? null;

  const handleToggleSeasonActive = async (seasonId: Id<"seasons">) => {
    try {
      await toggleSeasonActive({ seasonId });
      toast.success("Season status updated");
    } catch (error) {
      toast.error("Failed to update season status");
    }
  };

  const tabs = [
    { id: "overview" as const, label: "Overview" },
    { id: "players" as const, label: "Players" },
    { id: "fees" as const, label: "Fee Tracking" },
    { id: "apa" as const, label: "APA Payments" },
  ];

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="text-primary hover:text-primary-hover"
        >
          ← Back to Teams
        </button>
        <h1 className="text-3xl font-bold text-primary">{team.name}</h1>
      </div>

      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <h2 className="text-xl font-semibold mb-4">Team Overview</h2>
            {team.description && (
              <p className="text-secondary mb-4">{team.description}</p>
            )}
            
            {activeSeason ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-800">Active Season: {activeSeason.name}</h3>
                <p className="text-green-700 text-sm">
                  {activeSeason.totalWeeks} weeks • ${activeSeason.feePerWeek} per week
                  {activeSeason.byeWeeks && activeSeason.byeWeeks.length > 0 && (
                    <> • {activeSeason.byeWeeks.length} bye weeks</>
                  )}
                </p>
              </div>
            ) : (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800">No active season. Create one to start tracking fees.</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Seasons</h2>
              <CreateSeasonForm teamId={teamId} />
            </div>
            
            {seasons.length === 0 ? (
              <p className="text-secondary">No seasons created yet.</p>
            ) : (
              <div className="space-y-3">
                {seasons.map((season) => (
                  <div
                    key={season._id}
                    className={`border rounded-lg p-4 ${
                      season.isActive ? "border-green-200 bg-green-50" : "border-gray-200"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold">{season.name}</h3>
                        <p className="text-sm text-secondary">
                          {season.totalWeeks} weeks • ${season.feePerWeek} per week
                          {season.byeWeeks && season.byeWeeks.length > 0 && (
                            <> • {season.byeWeeks.length} bye weeks</>
                          )}
                        </p>
                        <p className="text-sm text-secondary">
                          Started: {new Date(season.startDate).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {season.isActive && (
                          <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                            Active
                          </span>
                        )}
                        <button
                          onClick={() => setEditingSeason(season)}
                          className="text-sm text-primary hover:text-primary-hover"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleSeasonActive(season._id)}
                          className="text-sm text-primary hover:text-primary-hover"
                        >
                          {season.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "players" && <PlayersManager teamId={teamId} teamName={team.name} />}

      {activeTab === "fees" && (
        seasons.length === 0 ? (
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <p className="text-secondary">Create and activate a season to start tracking fees.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <SeasonSelector
              seasons={seasons}
              selectedId={effectiveFeeSeasonId}
              onChange={setSelectedFeeSeasonId}
            />
            {feeSeason && <FeeTracker teamId={teamId} season={feeSeason} />}
          </div>
        )
      )}

      {activeTab === "apa" && (
        seasons.length === 0 ? (
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <p className="text-secondary">Create and activate a season to start tracking APA payments.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <SeasonSelector
              seasons={seasons}
              selectedId={effectiveApaSeasonId}
              onChange={setSelectedApaSeasonId}
            />
            {apaSeason && <APAPayments teamId={teamId} season={apaSeason} />}
          </div>
        )
      )}

      {editingSeason && (
        <EditSeasonForm
          season={editingSeason}
          onClose={() => setEditingSeason(null)}
        />
      )}
    </div>
  );
}
