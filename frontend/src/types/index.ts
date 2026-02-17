export interface UserResponse {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface DocumentResponse {
  id: string;
  original_filename: string;
  file_size_bytes: number;
  status: string;
  uploaded_at: string;
}

export interface AnalysisResultResponse {
  id: string;
  word_count: number | null;
  char_count: number | null;
  top_words: Record<string, number> | null;
  extracted_text: string | null;
  processed_at: string | null;
}

export interface DocumentDetail extends DocumentResponse {
  analysis_result: AnalysisResultResponse | null;
}

export interface MessageResponse {
  message: string;
}
