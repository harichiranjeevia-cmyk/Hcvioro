import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export async function getBusinessInsights(salesData: any[], inventory: any[]) {
  try {
    const prompt = `
      As a business assistant, analyze this store data and provide 3 short, actionable insights for growth.
      Sales Data: ${JSON.stringify(salesData)}
      Inventory: ${JSON.stringify(inventory)}
      
      Format your response as a JSON array of strings. 
      Example: ["Insight 1", "Insight 2", "Insight 3"]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Insights error:", error);
    return ["Maintain inventory levels for top products.", "Review seasonal sales trends.", "Focus on customer loyalty programs."];
  }
}

export async function analyzeProductImage(base64Data: string, mimeType: string, inventory: any[]) {
  try {
    const formattedInventory = inventory.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      barcode: p.barcode,
      description: p.description
    }));

    const prompt = `
      You are an advanced AI vision-based product scanner integrated inside the VIORA RETAIL EDGE dashboard.
      Your goal is to inspect the attached product image and determine if it matches any product currently in the store's inventory.
      If it matches an inventory item (confidence > 0.75), output the item ID under "matchedProductId".
      If it does not match any current product, suggest estimated/extracted details to help fast-register this product.

      Available Inventory items:
      ${JSON.stringify(formattedInventory)}

      Please respond with a single JSON object. Do not wrap in markdown or backticks.
      Schema:
      {
        "matchedProductId": "string | null", // The exact ID of the matched product from the inventory, or null if no strong match
        "confidence": 0.95, // Numerical confidence (0.00 to 1.00) of your recognition or match
        "name": "string", // Extracted or inferred product name (exact name of inventory match if matched, otherwise a clean suggested retail name)
        "category": "string", // Match category, or suggest a standard short category (e.g. Fluids, Fast Food, Apparel, Auto Parts, Electronics, Groceries)
        "price": 249.99, // Present retail price or a suggested market retail price as a number
        "description": "string", // Visual description of the detected object (flavor/color, build, estimated size)
        "barcode": "string" // Barcode or code text ONLY if you can extract / OCR a barcode value from the image. Otherwise empty string "".
      }
    `;

    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: base64Data
      }
    };

    const textPart = {
      text: prompt
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Image analysis error:", error);
    throw error;
  }
}

