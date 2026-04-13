import { NextRequest, NextResponse } from "next/server";
import { getVectorStore, NVIDIAEmbeddings } from "../../../lib/vectorStore";
import OpenAI from "openai";

export const runtime = 'nodejs';

const openai = new OpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  baseURL: process.env.NVIDIA_BASE_URL,
});

export const maxDuration = 60; // Allow enough time for retrieval + generated response

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();
    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: "No messages provided" }, { status: 400 });
    }

    const userMessage = messages[messages.length - 1].content;

    // 1. Retrieve relevant chunks
    const embeddings = new NVIDIAEmbeddings({
      model: "nvidia/nv-embedqa-e5-v5", 
      apiKey: process.env.NVIDIA_API_KEY as string,
      inputType: "query",
    });
    const store = await getVectorStore(embeddings);
    const results = await store.similaritySearch(userMessage, 5);

    // If there is only the dummy init document, or no actual documents
    const validResults = results.filter(r => !r.metadata.system);
    
    if (validResults.length === 0) {
      return NextResponse.json({
        role: "assistant",
        content: "I do not have any uploaded documents to reference for this question. Please upload a policy or compliance document first so I can provide accurate, cited answers.",
        citations: []
      });
    }

    // 2. Format context for the prompt
    let contextStr = "AVAILABLE DOCUMENT CONTEXT:\n\n";
    validResults.forEach((res, i) => {
      contextStr += `--- CHUNK ${i + 1} ---\n`;
      contextStr += `Source: ${res.metadata.docName}\n`;
      contextStr += `Section: ${res.metadata.sectionTitle}\n`;
      contextStr += `Page: ${res.metadata.pageNumber}\n`;
      contextStr += `Content:\n${res.pageContent}\n\n`;
    });

    // 3. Prepare chat completion
    const systemPromptStr = `You are a government policy assistant. 
Answer only from the provided document context. 
Always cite your sources with document name, section, and page number using exactly this format:
[Source: {docName}, Section {sectionTitle}, Page {pageNumber}]

If the answer is not in the documents, say so explicitly. Never hallucinate.
Do not use prior knowledge outside the provided chunks.`;

    const chatMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPromptStr + "\n\n" + contextStr },
      ...messages
    ];

    // 4. Send to LLaMA 3.3 70B
    const response = await openai.chat.completions.create({
      model: process.env.MODEL_NAME || "meta/llama-3.3-70b-instruct",
      messages: chatMessages,
      temperature: 0.2, // defined in constraints
      max_tokens: 1024,
    });

    const answer = response.choices[0]?.message?.content || "No response generated.";

    return NextResponse.json({
      role: "assistant",
      content: answer,
      citations: validResults.map(r => ({
        docName: r.metadata.docName,
        sectionTitle: r.metadata.sectionTitle,
        pageNumber: r.metadata.pageNumber
      }))
    });

  } catch (error: any) {
    console.error("Chat error:", error);
    return NextResponse.json({ error: error.message || "Failed to process chat query" }, { status: 500 });
  }
}
