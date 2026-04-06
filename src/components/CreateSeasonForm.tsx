import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface CreateSeasonFormProps {
  teamId: Id<"teams">;
}

export function CreateSeasonForm({ teamId }: CreateSeasonFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [totalWeeks, setTotalWeeks] = useState(10);
  const [feePerWeek, setFeePerWeek] = useState(25);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [byeWeeks, setByeWeeks] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const createSeason = useMutation(api.seasons.createSeason);

  const handleByeWeekToggle = (week: number) => {
    setByeWeeks(prev => 
      prev.includes(week) 
        ? prev.filter(w => w !== week)
        : [...prev, week].sort((a, b) => a - b)
    );
  };

  const chargeableWeeks = totalWeeks - byeWeeks.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await createSeason({
        name: name.trim(),
        teamId,
        totalWeeks,
        feePerWeek,
        startDate,
        byeWeeks: byeWeeks.length > 0 ? byeWeeks : undefined,
      });
      toast.success("Season created successfully!");
      setName("");
      setTotalWeeks(10);
      setFeePerWeek(25);
      setStartDate(new Date().toISOString().split('T')[0]);
      setByeWeeks([]);
      setIsOpen(false);
    } catch (error) {
      toast.error("Failed to create season");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors"
      >
        Create Season
      </button>
    );
  }

  return (
    <div className="bg-white rounded-lg border shadow-sm p-6">
      <h3 className="text-lg font-semibold mb-4">Create New Season</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Season Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
            placeholder="e.g., Spring 2024"
            required
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Total Weeks</label>
            <input
              type="number"
              value={totalWeeks}
              onChange={(e) => setTotalWeeks(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
              min="1"
              max="52"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Fee per Week ($)</label>
            <input
              type="number"
              value={feePerWeek}
              onChange={(e) => setFeePerWeek(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
              min="0"
              step="0.01"
              required
            />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">Bye Weeks (Optional)</label>
          <p className="text-sm text-gray-600 mb-3">
            Select weeks where no fees will be charged (e.g., holidays, breaks)
          </p>
          <div className="grid grid-cols-5 md:grid-cols-10 gap-2 mb-3">
            {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((week) => {
              const isSelected = byeWeeks.includes(week);
              
              return (
                <button
                  key={week}
                  type="button"
                  onClick={() => handleByeWeekToggle(week)}
                  className={`p-2 text-sm rounded border ${
                    isSelected
                      ? "bg-red-100 text-red-800 border-red-300"
                      : "bg-white text-gray-700 border-gray-300 hover:border-primary"
                  }`}
                >
                  {week}
                </button>
              );
            })}
          </div>
          
          {byeWeeks.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800">
                Bye weeks: {byeWeeks.join(", ")} 
                <br />
                Chargeable weeks: {chargeableWeeks} of {totalWeeks}
              </p>
            </div>
          )}
        </div>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-sm text-blue-800">
            Total season cost: ${(chargeableWeeks * feePerWeek).toFixed(2)} (split among all players)
            {byeWeeks.length > 0 && (
              <>
                <br />
                <span className="text-xs">
                  ({chargeableWeeks} chargeable weeks × ${feePerWeek} per week)
                </span>
              </>
            )}
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "Creating..." : "Create Season"}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
