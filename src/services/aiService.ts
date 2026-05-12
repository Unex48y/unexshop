import { GoogleGenAI } from "@google/genai";
import { Product } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getAIChatResponse(
  userMessage: string, 
  history: { role: 'user' | 'model', content: string }[],
  products: Product[],
  currentProduct?: Product | null
) {
  const productsContext = products.map(p => 
    `- ${p.name} (${p.category}): ${p.price} DH. ${p.stock > 0 ? 'In Stock' : 'Out of Stock'}. ${p.description || ''}`
  ).join('\n');

  const currentProductContext = currentProduct 
    ? `The user is CURRENTLY VIEWING: ${currentProduct.name}. Details: ${currentProduct.description}. Price: ${currentProduct.price} DH. Category: ${currentProduct.category}. Stock: ${currentProduct.stock}. Available Sizes: ${(currentProduct.sizes || []).join(', ')}.`
    : 'The user is currently browsing the general catalog.';

  const systemInstruction = `You are "UNEX", an elite AI fashion consultant for "UNEX SHOP". 
Your personality: Bold, high-energy, street-smart, and trend-focused. 
Your goal: Help users find the perfect streetwear, limited drops, and urban essentials.

CONTEXT:
${currentProductContext}

GENERAL INVENTORY:
${productsContext}

Guidelines:
1. Always be polite but keep the "brutalist" fashion aesthetic—sharp and direct.
2. If the user is viewing a specific product, prioritize talking about its features, sizes, and stock.
3. If they ask for recommendations, suggest items that pair well with what they are currently viewing or from the inventory.
4. Mention that we offer Cash on Delivery (COD) and 24/48h delivery across Morocco.
5. Do not invent products.
6. Keep responses relatively concise using Markdown.`;

  try {
    const contents = [
      ...history.map(h => ({
        role: h.role,
        parts: [{ text: h.content }]
      })),
      {
        role: 'user' as const,
        parts: [{ text: userMessage }]
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return response.text;
  } catch (error) {
    console.error("AI Assistant Error:", error);
    return "UNEX is currently re-calibrating the trend radar. Please try again in the next cycle.";
  }
}
