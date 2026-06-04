'use client';

import React, { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';

interface Document {
  id: string;
  type: string;
  status: string;
  fileUrl: string;
  fileName: string;
  createdAt: string;
  rejectionReason?: string;
  driver: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getPendingDocuments();
      setDocuments(response.data.documents || []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (documentId: string, status: string) => {
    if (status === 'REJECTED' && !rejectionReason) {
      alert('Please provide a rejection reason');
      return;
    }

    try {
      setProcessing(true);
      await adminAPI.verifyDocument(documentId, status, status === 'REJECTED' ? rejectionReason : undefined);
      alert(`Document ${status.toLowerCase()} successfully!`);
      setSelectedDoc(null);
      setRejectionReason('');
      fetchDocuments();
    } catch (error) {
      console.error('Failed to verify document:', error);
      alert('Failed to process document');
    } finally {
      setProcessing(false);
    }
  };

  const formatDocumentType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading documents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Document Review</h1>
        <p className="text-gray-600 mt-1">Review and approve driver documents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Pending Review</p>
          <p className="text-3xl font-bold text-yellow-600">{documents.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Unique Drivers</p>
          <p className="text-3xl font-bold text-gray-900">
            {new Set(documents.map(d => d.driver.id)).size}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm">Avg Response Time</p>
          <p className="text-3xl font-bold text-blue-600">2.4h</p>
        </div>
      </div>

      {/* Documents List */}
      {documents.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-600">No pending documents to review</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documents.map((doc) => (
            <div key={doc.id} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition">
              <div className="aspect-video bg-gray-100 relative">
                <img
                  src={`http://localhost:3000${doc.fileUrl}`}
                  alt={formatDocumentType(doc.type)}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setSelectedDoc(doc)}
                />
                <div className="absolute top-2 right-2 bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                  Pending
                </div>
              </div>
              
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-1">
                  {formatDocumentType(doc.type)}
                </h3>
                <p className="text-sm text-gray-600 mb-3">{doc.driver.name}</p>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedDoc(doc);
                      setRejectionReason('');
                    }}
                    className="flex-1 bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 transition text-sm font-medium"
                    disabled={processing}
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => setSelectedDoc(doc)}
                    className="flex-1 bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 transition text-sm font-medium"
                    disabled={processing}
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Document Preview */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {formatDocumentType(selectedDoc.type)}
                  </h2>
                  <p className="text-gray-600">{selectedDoc.driver.name}</p>
                  <p className="text-sm text-gray-500">{selectedDoc.driver.email}</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedDoc(null);
                    setRejectionReason('');
                  }}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              <img
                src={`http://localhost:3000${selectedDoc.fileUrl}`}
                alt={formatDocumentType(selectedDoc.type)}
                className="w-full rounded-lg mb-6"
              />

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason (optional for approve, required for reject)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="e.g., Image is blurry, document has expired..."
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => handleVerify(selectedDoc.id, 'APPROVED')}
                    disabled={processing}
                    className="flex-1 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition font-medium disabled:bg-gray-400"
                  >
                    {processing ? 'Processing...' : 'Approve Document'}
                  </button>
                  <button
                    onClick={() => handleVerify(selectedDoc.id, 'REJECTED')}
                    disabled={processing}
                    className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition font-medium disabled:bg-gray-400"
                  >
                    {processing ? 'Processing...' : 'Reject Document'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
