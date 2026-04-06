import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CreateTeamForm } from "./CreateTeamForm";
import { TeamView } from "./TeamView";
import { Id } from "../../convex/_generated/dataModel";

export function TeamDashboard() {
  const teams = useQuery(api.teams.getUserTeams) || [];
  const [selectedTeamId, setSelectedTeamId] = useState<Id<"teams"> | null>(null);

  if (teams.length === 0) {
    return (
      <div className="max-w-md mx-auto mt-16">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary mb-4">Welcome to Team Fee Tracker</h1>
          <p className="text-secondary mb-8">Create your first team to get started</p>
        </div>
        <CreateTeamForm />
      </div>
    );
  }

  if (selectedTeamId) {
    return (
      <TeamView 
        teamId={selectedTeamId} 
        onBack={() => setSelectedTeamId(null)} 
      />
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-primary">Your Teams</h1>
        <CreateTeamForm />
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teams.map((team) => (
          <div
            key={team._id}
            className="bg-white rounded-lg border shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => setSelectedTeamId(team._id)}
          >
            <h3 className="text-xl font-semibold mb-2">{team.name}</h3>
            {team.description && (
              <p className="text-secondary text-sm">{team.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
