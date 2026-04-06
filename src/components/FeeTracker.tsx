import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id, Doc } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface FeeTrackerProps {
  teamId: Id<"teams">;
  season: Doc<"seasons">;
}

interface EditingRecord {
  recordId: Id<"feeRecords">;
  amount: number;
  paidDate: string;
  notes: string;
}

export function FeeTracker({ teamId, season }: FeeTrackerProps) {
  const feesSummary = useQuery(api.fees.getPlayerFeesSummary, { 
    teamId, 
    seasonId: season._id 
  }) || [];
  
  const [selectedPlayer, setSelectedPlayer] = useState<Id<"players"> | null>(null);
  const [amount, setAmount] = useState(season.feePerWeek);
  const [paidDate, setPaidDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EditingRecord | null>(null);
  
  const recordFeePayment = useMutation(api.fees.recordFeePayment);
  const updateFeePayment = useMutation(api.fees.updateFeePayment);
  const deleteFeeRecord = useMutation(api.fees.deleteFeeRecord);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayer) return;

    setIsSubmitting(true);
    try {
      await recordFeePayment({
        playerId: selectedPlayer,
        seasonId: season._id,
        amount,
        paidDate,
        notes: notes.trim() || undefined,
      });
      toast.success("Fee payment recorded!");
      
      setSelectedPlayer(null);
      setAmount(season.feePerWeek);
      setPaidDate(new Date().toISOString().split('T')[0]);
      setNotes("");
    } catch (error: any) {
      toast.error(error.message || "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditRecord = (record: any) => {
    setEditingRecord({
      recordId: record._id,
      amount: record.amount,
      paidDate: record.paidDate,
      notes: record.notes || "",
    });
  };

  const handleUpdateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;

    setIsSubmitting(true);
    try {
      await updateFeePayment({
        recordId: editingRecord.recordId,
        amount: editingRecord.amount,
        paidDate: editingRecord.paidDate,
        notes: editingRecord.notes.trim() || undefined,
      });
      toast.success("Payment record updated!");
      setEditingRecord(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to update payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRecord = async (recordId: Id<"feeRecords">) => {
    try {
      await deleteFeeRecord({ recordId });
      toast.success("Payment record deleted");
    } catch (error) {
      toast.error("Failed to delete record");
    }
  };

  const totalCollected = feesSummary.reduce((sum, player) => sum + player.totalPaid, 0);
  const totalOwed = feesSummary.reduce((sum, player) => sum + player.totalOwed, 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Collected</h3>
          <p className="text-2xl font-bold text-green-600">${totalCollected.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Owed</h3>
          <p className="text-2xl font-bold text-blue-600">${totalOwed.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Outstanding</h3>
          <p className="text-2xl font-bold text-red-600">${(totalOwed - totalCollected).toFixed(2)}</p>
        </div>
      </div>

      {/* Season Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-800 mb-2">Season Information</h3>
        <p className="text-sm text-blue-700">
          <strong>Total season cost:</strong> ${(season.totalWeeks - (season.byeWeeks?.length || 0)) * season.feePerWeek} (split among {feesSummary.length} players)
          <br />
          <strong>Cost per player:</strong> ${feesSummary.length > 0 ? (((season.totalWeeks - (season.byeWeeks?.length || 0)) * season.feePerWeek) / feesSummary.length).toFixed(2) : '0.00'}
          {season.byeWeeks && season.byeWeeks.length > 0 && (
            <>
              <br />
              <strong>Bye weeks:</strong> {season.byeWeeks.join(", ")} (no fees charged)
            </>
          )}
        </p>
      </div>

      {/* Record Payment Form */}
      <div className="bg-white rounded-lg border shadow-sm p-6">
        <h2 className="text-xl font-semibold mb-4">Record Fee Payment</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Player</label>
              <select
                value={selectedPlayer || ""}
                onChange={(e) => setSelectedPlayer(e.target.value as Id<"players"> || null)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                required
              >
                <option value="">Select a player</option>
                {feesSummary.map(({ player }) => (
                  <option key={player._id} value={player._id}>
                    {player.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Date Paid</label>
              <input
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Amount ($)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
              min="0"
              step="0.01"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
              placeholder="Add any notes about this payment"
            />
          </div>
          
          <button
            type="submit"
            disabled={isSubmitting || !selectedPlayer}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "Recording..." : "Record Payment"}
          </button>
        </form>
      </div>

      {/* Player Fee Summary */}
      <div className="bg-white rounded-lg border shadow-sm p-6">
        <h2 className="text-xl font-semibold mb-4">Player Fee Summary</h2>
        {feesSummary.length === 0 ? (
          <p className="text-secondary">No players found. Add players to start tracking fees.</p>
        ) : (
          <div className="space-y-4">
            {feesSummary.map(({ player, totalPaid, totalOwed, balance, chargeableWeeks, feeRecords }) => (
              <div key={player._id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold">{player.name}</h3>
                    <div className="text-sm text-secondary space-x-4">
                      <span>Paid: ${totalPaid.toFixed(2)}</span>
                      <span>Owed: ${totalOwed.toFixed(2)}</span>
                      <span className={balance > 0 ? "text-red-600" : balance < 0 ? "text-green-600" : "text-gray-600"}>
                        {balance > 0 
                          ? `Outstanding Balance: $${balance.toFixed(2)}`
                          : balance < 0 
                          ? `Overpaid Balance: $${Math.abs(balance).toFixed(2)}`
                          : "Balance: $0.00"
                        }
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-sm px-2 py-1 rounded-full ${
                      balance === 0 
                        ? "bg-green-100 text-green-800" 
                        : balance > 0
                        ? balance < totalOwed / 2 
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                        : "bg-blue-100 text-blue-800"
                    }`}>
                      {balance === 0 
                        ? "Paid in Full" 
                        : balance > 0
                        ? balance < totalOwed / 2 
                          ? "Partial" 
                          : "Outstanding"
                        : "Overpaid"
                      }
                    </div>
                  </div>
                </div>
                
                {feeRecords.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <h4 className="text-sm font-medium mb-2">Payment History</h4>
                    <div className="space-y-1">
                      {feeRecords.map((record) => (
                        <div key={record._id} className="flex justify-between items-center text-sm">
                          <span>
                            ${record.amount.toFixed(2)}
                            {record.notes && ` (${record.notes})`}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-500">
                              {new Date(record.paidDate).toLocaleDateString()}
                            </span>
                            <button
                              onClick={() => handleEditRecord(record)}
                              className="text-blue-600 hover:text-blue-800 text-xs"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(record._id)}
                              className="text-red-600 hover:text-red-800 text-xs"
                            >
                              Delete
                            </button>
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

      {/* Edit Payment Modal */}
      {editingRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Edit Payment</h3>
                <button
                  onClick={() => setEditingRecord(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              
              <form onSubmit={handleUpdateRecord} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Amount ($)</label>
                  <input
                    type="number"
                    value={editingRecord.amount}
                    onChange={(e) => setEditingRecord({
                      ...editingRecord,
                      amount: parseFloat(e.target.value) || 0
                    })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Date Paid</label>
                  <input
                    type="date"
                    value={editingRecord.paidDate}
                    onChange={(e) => setEditingRecord({
                      ...editingRecord,
                      paidDate: e.target.value
                    })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
                  <input
                    type="text"
                    value={editingRecord.notes}
                    onChange={(e) => setEditingRecord({
                      ...editingRecord,
                      notes: e.target.value
                    })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="Add any notes about this payment"
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? "Updating..." : "Update Payment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRecord(null)}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
