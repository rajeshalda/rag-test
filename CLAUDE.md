RAG Test Project Requirements
Project Goal: Simple RAG system that loads text documents, creates embeddings, and answers questions
Technical Requirements:
Environment:

Node.js project with TypeScript
Use EmbedJS framework
Azure OpenAI integration
VS Code development

Core Features:

Document Loading: Load text files (.txt)
Text Processing: Split documents into chunks
Embedding Creation: Generate embeddings using Azure OpenAI
Vector Storage: Store embeddings (in-memory for testing)
Query Interface: Simple CLI to ask questions
Answer Generation: Return relevant answers based on retrieved chunks

Dependencies:

@llm-tools/embedjs
typescript
@types/node

Project Structure:
rag-test/
├── src/
│   ├── index.ts
│   └── config.ts
├── data/
│   └── sample.txt
├── package.json
└── tsconfig.json
Expected Functionality:

Load sample text document
Ask questions via CLI
Get contextually relevant answers
Display source chunks used for answers

Test Data: Create a sample.txt with any content (company info, documentation, etc.)
Output: Console-based Q&A system demonstrating RAG pipeline working end-to-end.