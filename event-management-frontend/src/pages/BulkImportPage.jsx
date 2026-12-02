import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  Download,
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import FeedbackBanner from '../components/FeedbackBanner';
import { useGetEventsQuery } from '../features/events/eventsAPI';
import { useGetAllSessionsQuery } from '../features/sessions/sessionsAPI';
import { useImportCsvMutation } from '../features/registrations/registrationsAPI';
import { getApiErrorMessage } from '../utils/formatters';

export default function BulkImportPage() {
  const fileInputRef = useRef(null);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [importReport, setImportReport] = useState(null);

  const { data: events = [] } = useGetEventsQuery();
  const { data: sessions = [], isLoading: sessionsLoading } =
    useGetAllSessionsQuery();
  const [importCsv, { isLoading: isUploading }] = useImportCsvMutation();

  const targetSessionId = selectedSession || sessions[0]?._id || '';

  const handleFilePick = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setFeedback({
        type: 'error',
        message: 'Please select a valid .csv file.',
      });
      return;
    }
    setSelectedFile(file);
    setFeedback(null);
    setImportReport(null);
  };

  const handleDownloadSample = () => {
    const csvContent =
      'attendeeName,attendeeEmail\nAlice Example,alice@example.com\nBob Example,bob@example.com\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-attendees.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!targetSessionId) {
      setFeedback({
        type: 'error',
        message: 'Please select a target session.',
      });
      return;
    }
    if (!selectedFile) {
      setFeedback({
        type: 'error',
        message: 'Please select a CSV file to upload.',
      });
      return;
    }

    setFeedback(null);
    try {
      const res = await importCsv({
        sessionId: targetSessionId,
        file: selectedFile,
      }).unwrap();
      const report = Array.isArray(res?.report) ? res.report : [];
      setImportReport(report);
      const createdCount = report.filter((r) => r.status === 'created').length;
      setFeedback({
        type: 'success',
        message: `Import completed: ${createdCount} created out of ${report.length} rows.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'CSV import failed.'),
      });
    }
  };

  const getEventName = (eventId) =>
    events.find((e) => e._id === eventId)?.name || 'Event';

  const summaryCounts = importReport
    ? {
        created: importReport.filter((r) => r.status === 'created').length,
        duplicate: importReport.filter((r) => r.status === 'duplicate').length,
        rejected: importReport.filter(
          (r) => r.status === 'rejected' || r.status === 'error'
        ).length,
      }
    : null;

  return (
    <DashboardLayout role="organizer" searchPlaceholder="Search events, sessions...">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[#1E1B4B] tracking-tight">
          Bulk Import
        </h1>
        <p className="text-sm text-[#6B6A88] mt-1">
          Upload CSV to register multiple attendees
        </p>
      </div>

      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-5 sm:p-8">
          <div className="mb-6">
            <label
              htmlFor="bulk-session-select"
              className="block text-xs font-semibold text-[#4E4C6E] uppercase tracking-wider mb-2"
            >
              Target Session
            </label>
            <select
              id="bulk-session-select"
              disabled={sessionsLoading || sessions.length === 0}
              value={targetSessionId}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="w-full rounded-xl border border-[#E5E2F3] bg-[#FAF9FE] px-4 py-2.5 text-sm text-[#1E1B4B] outline-none focus:border-[#5B45F8]"
            >
              {sessions.length === 0 ? (
                <option value="">No active sessions available</option>
              ) : (
                sessions.map((ses) => (
                  <option key={ses._id} value={ses._id}>
                    {ses.title} — {getEventName(ses.event)} (
                    {ses.activeSeats ?? 0}/{ses.capacity} seats used)
                  </option>
                ))
              )}
            </select>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              handleFilePick(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-[#5B45F8] bg-[#EEF0FF]'
                : 'border-[#CFC8F7] bg-[#F9F8FF] hover:border-[#5B45F8] hover:bg-[#F3F1FF]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />

            <div className="w-16 h-16 rounded-2xl bg-white border border-[#E5E2F3] shadow-sm flex items-center justify-center mx-auto mb-4 text-[#7C67FF]">
              <UploadCloud className="w-8 h-8" />
            </div>

            <h2 className="text-base sm:text-lg font-bold text-[#1E1B4B]">
              Drag &amp; drop your CSV file here
            </h2>
            <p className="text-sm text-[#6B6A88] mt-1">
              or{' '}
              <span className="font-semibold text-[#5B45F8] underline">
                click to browse
              </span>
            </p>
            <p className="text-xs text-[#8E8CA8] mt-3">
              Accepted format: CSV (max 5MB) &bull; Required columns:{' '}
              <code className="text-[#5B45F8] font-medium">
                attendeeName, attendeeEmail
              </code>
            </p>

            {selectedFile && (
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#D5CFF8] text-xs font-semibold text-[#1E1B4B]">
                <FileSpreadsheet className="w-4 h-4 text-[#5B45F8]" />
                <span>{selectedFile.name}</span>
              </div>
            )}
          </div>

          {feedback && (
            <div className="mt-5">
              <FeedbackBanner
                type={feedback.type}
                message={feedback.message}
                onClose={() => setFeedback(null)}
              />
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-6 pt-5 border-t border-[#F0EEF8]">
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2DFF2] bg-white hover:bg-[#FAF9FE] text-sm font-semibold text-[#1E1B4B] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#5B45F8]" />
              <span>Download Sample</span>
            </button>

            <button
              type="button"
              disabled={isUploading || !targetSessionId || !selectedFile}
              onClick={handleUpload}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#5B45F8] to-[#6E56FF] hover:from-[#4C36EB] hover:to-[#5B45F8] text-white text-sm font-semibold shadow-[0_6px_18px_rgba(91,69,248,0.28)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <span>Upload File</span>
              )}
            </button>
          </div>
        </div>

        {/* Per-row Import Report */}
        {importReport && summaryCounts && (
          <div className="bg-white rounded-2xl border border-[#ECEAF6] shadow-[0_2px_12px_rgba(30,27,75,0.03)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-base font-bold text-[#1E1B4B]">
                Import Report ({importReport.length} rows)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-[#E6FAF0] text-[#15803D]">
                  {summaryCounts.created} Created
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309]">
                  {summaryCounts.duplicate} Duplicate
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#DC2626]">
                  {summaryCounts.rejected} Rejected
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#ECEAF6] rounded-xl">
              <table className="w-full min-w-[520px] text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#FAF9FE] border-b border-[#ECEAF6] text-xs font-semibold text-[#6B6A88] uppercase">
                    <th className="py-3 px-3.5">Attendee Name</th>
                    <th className="py-3 px-3.5">Email</th>
                    <th className="py-3 px-3.5">Result</th>
                    <th className="py-3 px-3.5">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F3FA]">
                  {importReport.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3.5 font-medium text-[#1E1B4B]">
                        {item.row?.attendeeName || '—'}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#4E4C6E]">
                        {item.row?.attendeeEmail || '—'}
                      </td>
                      <td className="py-2.5 px-3.5">
                        {item.status === 'created' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Created
                          </span>
                        ) : item.status === 'duplicate' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Duplicate
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626]">
                            <XCircle className="w-3.5 h-3.5" />
                            {item.status}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-xs text-[#6B6A88]">
                        {item.reason || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
