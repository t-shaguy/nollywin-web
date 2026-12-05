import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TriviaBulkUpload } from "../trivia-bulk-upload";
import { bulkUploadTriviaQuestions, downloadTriviaQuestionsTemplate } from "@/lib/api/admin";
import { useAdminToast } from "../toast";

// Mock dependencies
jest.mock("@/lib/api/admin");
jest.mock("../toast");

const mockBulkUpload = bulkUploadTriviaQuestions as jest.MockedFunction<typeof bulkUploadTriviaQuestions>;
const mockDownloadTemplate = downloadTriviaQuestionsTemplate as jest.MockedFunction<typeof downloadTriviaQuestionsTemplate>;
const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  warning: jest.fn(),
};

(useAdminToast as jest.Mock).mockReturnValue(mockToast);

describe("TriviaBulkUpload", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders empty form state", () => {
    render(<TriviaBulkUpload />);
    
    expect(screen.getByText(/Bulk Upload Questions/i)).toBeInTheDocument();
    expect(screen.getByText(/Download template/i)).toBeInTheDocument();
    expect(screen.getByText(/Click to select file/i)).toBeInTheDocument();
    expect(screen.getByText(/Use the team template/i)).toBeInTheDocument();
  });

  it("displays 202 success preview with stage breakdown", async () => {
    const file = new File(["test"], "questions.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    
    mockBulkUpload.mockResolvedValueOnce({
      status: "PENDING_APPROVAL",
      changeRequestId: "cr-123",
      message: "Upload successful",
      preview: {
        sheet: "Sheet1",
        rowsRead: 802,
        toCreate: 797,
        byStage: {
          "Stage 1": 266,
          "Stage 2": 266,
          "Stage 3": 265,
        },
        category: "General",
        duplicatesInFile: 4,
        alreadyInSystem: 1,
        skipped: ["Row 5: Duplicate question", "Row 10: Already exists"],
      },
    });

    render(<TriviaBulkUpload />);

    // Select file
    const input = screen.getByLabelText(/click to select file/i).closest("div")!.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    // Upload
    const uploadButton = screen.getByRole("button", { name: /upload/i });
    fireEvent.click(uploadButton);

    // Wait for success state
    await waitFor(() => {
      expect(screen.getByText(/Waiting for a checker/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/797 questions will be added/i)).toBeInTheDocument();
    expect(screen.getByText(/Stage 1/i)).toBeInTheDocument();
    expect(screen.getByText("266")).toBeInTheDocument();
    expect(screen.getByText(/Category: General/i)).toBeInTheDocument();
    expect(screen.getByText(/4 duplicates skipped in the file/i)).toBeInTheDocument();
    expect(screen.getByText(/1 already in the system/i)).toBeInTheDocument();
    expect(screen.getByText(/Go to Approvals/i)).toBeInTheDocument();
  });

  it("displays 400 error with error list", async () => {
    const file = new File(["test"], "questions.csv", { type: "text/csv" });
    
    const errorResponse = {
      message: "File has validation errors",
      errors: [
        "Row 78: OPTION B is empty",
        "Row 392: QUESTIONS shows an Excel error (#NAME?)",
        "Row 500: CORRECT ANSWER must be A, B, C, or D",
      ],
      preview: {
        sheet: "Sheet1",
        rowsRead: 600,
        toCreate: 0,
        byStage: {},
        category: "General",
        duplicatesInFile: 0,
        alreadyInSystem: 0,
        skipped: [],
      },
    };

    mockBulkUpload.mockRejectedValueOnce(new Error(JSON.stringify(errorResponse)));

    render(<TriviaBulkUpload />);

    // Select file
    const input = screen.getByLabelText(/click to select file/i).closest("div")!.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    // Upload
    const uploadButton = screen.getByRole("button", { name: /upload/i });
    fireEvent.click(uploadButton);

    // Wait for error state
    await waitFor(() => {
      expect(screen.getByText(/File has validation errors/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Nothing was saved/i)).toBeInTheDocument();
    expect(screen.getByText(/Row 78: OPTION B is empty/i)).toBeInTheDocument();
    expect(screen.getByText(/Row 392: QUESTIONS shows an Excel error/i)).toBeInTheDocument();
    expect(screen.getByText(/Row 500: CORRECT ANSWER must be A, B, C, or D/i)).toBeInTheDocument();
    expect(screen.getByText(/Rows read: 600/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Copy errors/i })).toBeInTheDocument();
  });

  it("handles network failure gracefully", async () => {
    const file = new File(["test"], "questions.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    
    mockBulkUpload.mockRejectedValueOnce(new Error("Network error"));

    render(<TriviaBulkUpload />);

    // Select file
    const input = screen.getByLabelText(/click to select file/i).closest("div")!.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    // Upload
    const uploadButton = screen.getByRole("button", { name: /upload/i });
    fireEvent.click(uploadButton);

    // Wait for error state
    await waitFor(() => {
      expect(screen.getByText(/Network error/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Nothing was saved/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again/i })).toBeInTheDocument();
  });

  it("validates file type (only .xlsx and .csv)", () => {
    render(<TriviaBulkUpload />);

    const invalidFile = new File(["test"], "questions.txt", { type: "text/plain" });
    const input = screen.getByLabelText(/click to select file/i).closest("div")!.querySelector("input[type=file]") as HTMLInputElement;
    
    fireEvent.change(input, { target: { files: [invalidFile] } });

    expect(mockToast.error).toHaveBeenCalledWith("Please select an Excel (.xlsx) or CSV file");
  });

  it("downloads template when link clicked", async () => {
    mockDownloadTemplate.mockResolvedValueOnce();

    render(<TriviaBulkUpload />);

    const downloadLink = screen.getByText(/Download template/i);
    fireEvent.click(downloadLink);

    await waitFor(() => {
      expect(mockDownloadTemplate).toHaveBeenCalledTimes(1);
    });
  });

  it("resets form when Upload another file is clicked", async () => {
    const file = new File(["test"], "questions.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    
    mockBulkUpload.mockResolvedValueOnce({
      status: "PENDING_APPROVAL",
      changeRequestId: "cr-123",
      message: "Upload successful",
      preview: {
        sheet: "Sheet1",
        rowsRead: 10,
        toCreate: 10,
        byStage: { "Stage 1": 10 },
        category: "General",
        duplicatesInFile: 0,
        alreadyInSystem: 0,
        skipped: [],
      },
    });

    render(<TriviaBulkUpload />);

    // Upload file
    const input = screen.getByLabelText(/click to select file/i).closest("div")!.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: /upload/i }));

    await waitFor(() => {
      expect(screen.getByText(/Waiting for a checker/i)).toBeInTheDocument();
    });

    // Reset
    fireEvent.click(screen.getByRole("button", { name: /Upload another file/i }));

    // Should show empty form again
    expect(screen.getByText(/Click to select file/i)).toBeInTheDocument();
    expect(screen.queryByText(/Waiting for a checker/i)).not.toBeInTheDocument();
  });
});
