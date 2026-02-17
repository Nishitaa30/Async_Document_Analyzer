"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { DocumentDetail } from "@/types";
import { DashboardLayout } from "@/components/DashboardLayout";

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    const fetchDocument = async () => {
      try {
        const data = await api.getDocument(id);
        setDocument(data);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Failed to load document"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [id, isAuthenticated, router]);

  const handleProcess = async () => {
    if (!document) return;
    setError("");
    try {
      await api.processDocument(document.id);
      const data = await api.getDocument(id);
      setDocument(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Processing failed");
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileExtension = (filename: string) => {
    const ext = filename.split(".").pop()?.toUpperCase() || "FILE";
    return ext;
  };

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <DashboardLayout title="Document Details">
        <div style={{ textAlign: "center", padding: 60, color: "#aaa" }}>
          Loading...
        </div>
      </DashboardLayout>
    );
  }

  if (error || !document) {
    return (
      <DashboardLayout title="Document Details">
        <p className="error">{error || "Document not found"}</p>
        <button
          className="btn btn-ghost"
          onClick={() => router.push("/dashboard")}
        >
          Back to Dashboard
        </button>
      </DashboardLayout>
    );
  }

  const result = document.analysis_result;
  const topWordsEntries = result?.top_words
    ? Object.entries(result.top_words).sort(([, a], [, b]) => b - a)
    : [];
  const maxCount = topWordsEntries.length > 0 ? topWordsEntries[0][1] : 1;

  return (
    <DashboardLayout title="Document Details">
      {/* Back button */}
      <button
        className="btn btn-ghost"
        onClick={() => router.push("/dashboard")}
        style={{ marginBottom: 20, color: "white", borderColor: "rgba(255,255,255,0.3)" }}
      >
        &#8592; Back to Dashboard
      </button>

      {/* Document Header Card */}
      <div className="doc-header-card">
        <div className="doc-header-top">
          <div>
            <h1>{document.original_filename}</h1>
            <div className="doc-subtitle">
              {getFileExtension(document.original_filename)} Document
            </div>
          </div>
          <span className={`status-badge status-${document.status}`}>
            {document.status}
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <div className="label">File Size</div>
            <div className="value">{formatSize(document.file_size_bytes)}</div>
          </div>
          <div className="detail-item">
            <div className="label">Uploaded</div>
            <div className="value">
              {new Date(document.uploaded_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
          <div className="detail-item">
            <div className="label">Upload Time</div>
            <div className="value">
              {new Date(document.uploaded_at).toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        </div>

        {(document.status === "pending" || document.status === "failed") && (
          <div className="doc-actions">
            <button className="btn btn-success" onClick={handleProcess}>
              {document.status === "failed"
                ? "Retry Processing"
                : "Start Processing"}
            </button>
          </div>
        )}

        {document.status === "processing" && (
          <div className="doc-actions">
            <p className="processing-info" style={{ margin: 0 }}>
              Processing in progress... Refresh the page to check status.
            </p>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {result && (
        <>
          {/* Stat Cards */}
          <div className="stat-grid">
            <div className="stat-card words">
              <div className="stat-label">Word Count</div>
              <div className="stat-value">
                {result.word_count?.toLocaleString() ?? "N/A"}
              </div>
            </div>
            <div className="stat-card chars">
              <div className="stat-label">Character Count</div>
              <div className="stat-value">
                {result.char_count?.toLocaleString() ?? "N/A"}
              </div>
            </div>
            <div className="stat-card processed">
              <div className="stat-label">Processed At</div>
              <div className="stat-value small-text">
                {result.processed_at
                  ? new Date(result.processed_at).toLocaleString()
                  : "N/A"}
              </div>
            </div>
          </div>

          {/* Bar Chart - Top 10 Words */}
          {topWordsEntries.length > 0 && (
            <div className="card">
              <h2 className="section-title">Top 10 Words</h2>
              <div className="bar-chart">
                {topWordsEntries.map(([word, count], index) => (
                  <div className="bar-row" key={word}>
                    <div className="bar-rank">{index + 1}</div>
                    <div className="bar-label">{word}</div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${(count / maxCount) * 100}%` }}
                      />
                    </div>
                    <div className="bar-count">{count}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Extracted Text */}
          {result.extracted_text && (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "20px 28px 0 28px" }}>
                <h2 className="section-title">Extracted Text</h2>
              </div>
              <div className="extracted-text-wrapper">
                <div className="extracted-text-header">
                  <span>Content Preview</span>
                  <span className="line-count">
                    {result.extracted_text.split("\n").length} lines
                  </span>
                </div>
                <div className="extracted-text">{result.extracted_text}</div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
