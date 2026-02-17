"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { DocumentResponse } from "@/types";
import { DashboardLayout } from "@/components/DashboardLayout";

export default function DashboardPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const fetchDocuments = useCallback(async () => {
    try {
      const data = await api.listDocuments();
      setDocuments(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load documents"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    fetchDocuments();
  }, [isAuthenticated, router, fetchDocuments]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");
    try {
      await api.uploadDocument(file);
      await fetchDocuments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleProcess = async (id: string) => {
    setError("");
    try {
      await api.processDocument(id);
      await fetchDocuments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Processing failed");
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!isAuthenticated) return null;

  return (
    <DashboardLayout title="My Documents">
      <div className="header-row">
        <h1>Documents</h1>
        <label className="upload-label">
          {uploading ? "Uploading..." : "+ Upload Document"}
          <input
            type="file"
            accept=".txt,.pdf,.docx"
            onChange={handleUpload}
            disabled={uploading}
            style={{ display: "none" }}
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#aaa" }}>
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">&#128196;</div>
            <p>No documents yet. Upload your first document to get started.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Filename</th>
                <th>Size</th>
                <th>Uploaded</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <a
                      onClick={() => router.push(`/dashboard/${doc.id}`)}
                      className="link"
                      style={{ fontWeight: 600 }}
                    >
                      {doc.original_filename}
                    </a>
                  </td>
                  <td style={{ color: "#888" }}>{formatSize(doc.file_size_bytes)}</td>
                  <td style={{ color: "#888" }}>{formatDate(doc.uploaded_at)}</td>
                  <td>
                    <span className={`status-badge status-${doc.status}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td>
                    {(doc.status === "pending" || doc.status === "failed") && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleProcess(doc.id)}
                      >
                        Process
                      </button>
                    )}
                    {doc.status === "processing" && (
                      <span style={{ color: "#1e40af", fontSize: 13, fontWeight: 500 }}>
                        Processing...
                      </span>
                    )}
                    {doc.status === "completed" && (
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => router.push(`/dashboard/${doc.id}`)}
                      >
                        View Results
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
