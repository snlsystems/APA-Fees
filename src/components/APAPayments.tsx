import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id, Doc } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface APAPaymentsProps {
  teamId: Id<"teams">;
  season: Doc<"seasons">;
}

interface EditingPayment {
  paymentId: Id<"apaPayments">;
  amount: number;
  paymentDate: string;
  confirmationNumber: string;
  notes: string;
  isSent: boolean;
}

const emptyForm = () => ({
  amount: 0,
  paymentDate: new Date().toISOString().split("T")[0],
  confirmationNumber: "",
  notes: "",
  isSent: false,
});

export function APAPayments({ teamId, season }: APAPaymentsProps) {
  const payments = useQuery(api.apaPayments.getApaPayments, {
    teamId,
    seasonId: season._id,
  }) || [];

  const [form, setForm] = useState(emptyForm());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPayment, setEditingPayment] = useState<EditingPayment | null>(null);
  const [showForm, setShowForm] = useState(false);

  const createApaPayment = useMutation(api.apaPayments.createApaPayment);
  const updateApaPayment = useMutation(api.apaPayments.updateApaPayment);
  const toggleApaPaymentSent = useMutation(api.apaPayments.toggleApaPaymentSent);
  const deleteApaPayment = useMutation(api.apaPayments.deleteApaPayment);

  const chargeableWeeks = season.totalWeeks - (season.byeWeeks?.length || 0);
  const totalSeasonDue = chargeableWeeks * season.feePerWeek;

  const totalSent = payments
    .filter((p) => p.isSent)
    .reduce((sum, p) => sum + p.amount, 0);
  const totalPending = Math.max(0, totalSeasonDue - totalSent);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await createApaPayment({
        teamId,
        seasonId: season._id,
        amount: form.amount,
        paymentDate: form.paymentDate,
        confirmationNumber: form.confirmationNumber.trim() || undefined,
        notes: form.notes.trim() || undefined,
        isSent: form.isSent,
      });
      toast.success("APA payment recorded!");
      setForm(emptyForm());
      setShowForm(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setIsSubmitting(true);
    try {
      await updateApaPayment({
        paymentId: editingPayment.paymentId,
        amount: editingPayment.amount,
        paymentDate: editingPayment.paymentDate,
        confirmationNumber: editingPayment.confirmationNumber.trim() || undefined,
        notes: editingPayment.notes.trim() || undefined,
        isSent: editingPayment.isSent,
      });
      toast.success("Payment updated!");
      setEditingPayment(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to update payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleSent = async (paymentId: Id<"apaPayments">, currentlySent: boolean) => {
    try {
      await toggleApaPaymentSent({ paymentId });
      toast.success(currentlySent ? "Marked as pending" : "Marked as sent!");
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (paymentId: Id<"apaPayments">) => {
    try {
      await deleteApaPayment({ paymentId });
      toast.success("Payment record deleted");
    } catch {
      toast.error("Failed to delete record");
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Sent to APA</h3>
          <p className="text-2xl font-bold text-green-600">${totalSent.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Still Owed to APA</h3>
          <p className="text-2xl font-bold text-yellow-600">${totalPending.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-1">Season due: ${totalSeasonDue.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <h3 className="text-sm font-medium text-gray-500">Season Total Due</h3>
          <p className="text-2xl font-bold text-blue-600">${totalSeasonDue.toFixed(2)}</p>
          <p className="text-xs text-gray-400 mt-1">{chargeableWeeks} wks × ${season.feePerWeek}/wk</p>
        </div>
      </div>

      {/* Season context */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Season:</strong> {season.name} &nbsp;|&nbsp;
          <strong>Payments recorded:</strong> {payments.length} &nbsp;|&nbsp;
          <strong>Sent:</strong> {payments.filter((p) => p.isSent).length} &nbsp;
          <strong>Pending:</strong> {payments.filter((p) => !p.isSent).length}
        </p>
      </div>

      {/* Add Payment */}
      <div className="bg-white rounded-lg border shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">APA Payments</h2>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors"
            >
              + Log Payment
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 border rounded-lg p-4 bg-gray-50 mb-6">
            <h3 className="font-semibold text-gray-700">New APA Payment</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Amount ($)</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Payment Date</label>
                <input
                  type="date"
                  value={form.paymentDate}
                  onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Confirmation Number <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={form.confirmationNumber}
                onChange={(e) => setForm({ ...form, confirmationNumber: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="e.g. APA-2024-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Notes <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Any additional notes"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save Payment"}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setForm(emptyForm()); }}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Payment List */}
        {payments.length === 0 ? (
          <p className="text-secondary">No APA payments recorded yet for this season.</p>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => (
              <div
                key={payment._id}
                className={`border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  payment.isSent
                    ? "border-green-200 bg-green-50"
                    : "border-yellow-200 bg-yellow-50"
                }`}
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-lg font-bold">
                      ${payment.amount.toFixed(2)}
                    </span>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${
                        payment.isSent
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {payment.isSent ? "✓ Sent to APA" : "⏳ Pending"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    <strong>Date:</strong>{" "}
                    {new Date(payment.paymentDate).toLocaleDateString()}
                    {payment.confirmationNumber && (
                      <>
                        {" "}· <strong>Ref:</strong> {payment.confirmationNumber}
                      </>
                    )}
                  </p>
                  {payment.notes && (
                    <p className="text-sm text-gray-500 italic">{payment.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleToggleSent(payment._id, payment.isSent)}
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                      payment.isSent
                        ? "border-yellow-300 text-yellow-700 hover:bg-yellow-100"
                        : "border-green-300 text-green-700 hover:bg-green-100"
                    }`}
                  >
                    {payment.isSent ? "Mark Pending" : "Mark Sent"}
                  </button>
                  <button
                    onClick={() =>
                      setEditingPayment({
                        paymentId: payment._id,
                        amount: payment.amount,
                        paymentDate: payment.paymentDate,
                        confirmationNumber: payment.confirmationNumber || "",
                        notes: payment.notes || "",
                        isSent: payment.isSent,
                      })
                    }
                    className="text-xs px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-50 font-medium transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(payment._id)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 font-medium transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Edit APA Payment</h3>
                <button
                  onClick={() => setEditingPayment(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl leading-none"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Amount ($)</label>
                    <input
                      type="number"
                      value={editingPayment.amount}
                      onChange={(e) =>
                        setEditingPayment({
                          ...editingPayment,
                          amount: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Payment Date</label>
                    <input
                      type="date"
                      value={editingPayment.paymentDate}
                      onChange={(e) =>
                        setEditingPayment({ ...editingPayment, paymentDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Confirmation Number</label>
                  <input
                    type="text"
                    value={editingPayment.confirmationNumber}
                    onChange={(e) =>
                      setEditingPayment({ ...editingPayment, confirmationNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="e.g. APA-2024-001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <input
                    type="text"
                    value={editingPayment.notes}
                    onChange={(e) =>
                      setEditingPayment({ ...editingPayment, notes: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="Any additional notes"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? "Updating..." : "Update Payment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPayment(null)}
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
