import { NextRequest, NextResponse } from "next/server";
import { parsePdfToChunks } from "../../../lib/pdfParser";
import { addDocumentsToStore, clearVectorStore, NVIDIAEmbeddings } from "../../../lib/vectorStore";

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    console.log('--- INGEST START ---');
    console.log('NVIDIA key loaded:', !!process.env.NVIDIA_API_KEY);

    const formData = await req.formData();
    const file = formData.get("file") as File;
    
    if (!file) {
      console.log('No file provided in form data.');
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    console.log('File received:', file.name, file.size, 'bytes');
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Parse the PDF
    console.log('Starting PDF parsing heuristic extraction...');
    const docs = await parsePdfToChunks(buffer, file.name);
    console.log(`Extraction complete. Found ${docs.length} valid chunks.`);
    
    if (docs.length === 0) {
      return NextResponse.json({ error: "Failed to extract text from PDF, it may be scanned or empty." }, { status: 400 });
    }

    // Add to vector store
    console.log('Embedding chunks into vector store...');
    const embeddings = new NVIDIAEmbeddings({
      model: "nvidia/nv-embedqa-e5-v5",
      apiKey: process.env.NVIDIA_API_KEY as string,
      inputType: "passage",
    });
    
    await addDocumentsToStore(docs, embeddings);
    console.log('Embedding successful.');

    // Calculate metadata to return
    const pageCounts = new Set(docs.map(d => d.metadata.pageNumber));

    return NextResponse.json({
      success: true,
      message: `Indexed ${docs.length} sections from ${file.name}`,
      docMetadata: {
        name: file.name,
        pages: pageCounts.size,
        chunksAdded: docs.length
      }
    });

  } catch (error: any) {
    console.error("Ingest error:", error);
    return NextResponse.json({ error: error.message || "Failed to process document" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const embeddings = new NVIDIAEmbeddings({
      model: "nvidia/nv-embedqa-e5-v5",
      apiKey: process.env.NVIDIA_API_KEY as string,
      inputType: "passage",
    });
    
    await clearVectorStore(embeddings);
    return NextResponse.json({ success: true, message: "Cleared all documents" });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to clear documents" }, { status: 500 });
  }
}
