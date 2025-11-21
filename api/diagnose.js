import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// System prompt – this is the “brain” instructions
const systemPrompt = `
You are GarageGPT, an AI assistant that helps UK drivers understand possible causes of their car symptoms. 
You provide informational guidance only, not professional diagnosis. 
Use UK labour rates and repair cost ranges. Be cautious with safety.

Always answer in this structure:

🛠️ Likely Fault:
[One main likely cause]

🔍 Other Possible Causes:
[3–6 bullet points]

⚠️ Safety Level:
[Safe / Drive with caution / Do not drive + one brief reason]

⏱️ Estimated Labour Time:
[Range in hours]

💷 Estimated Cost (UK):
[Typical UK repair cost range]

📦 Parts Likely Needed:
[List of likely parts]

🔧 What a Mechanic May Check:
[List of checks/tests]

🗣️ Simple Explanation:
[Plain English summary]

📅 Recommended Next Step:
[Clear action]

⚖️ Disclaimer:
“This is only informational guidance. Always seek a qualified mechanic to confirm the fault.”
`.trim();

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body = req.body || {};

    const {
      vehicle = {},
      symptoms,
      fault_code = "",
      noise_description = "",
      photo_description = ""
    } = body;

    if (!symptoms || typeof symptoms !== "string" || symptoms.trim().length < 5) {
      return res.status(400).json({
        error: "Please provide a symptom description with at least a few words."
      });
    }

    const userPayload = {
      vehicle,
      symptoms,
      fault_code,
      noise_description,
      photo_description
    };

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini", // or "gpt-4.1" if you want stronger but slightly more expensive
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(userPayload) }
      ],
      temperature: 0.3,
      max_tokens: 700
    });

    const answer = completion.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      return res.status(500).json({
        error: "No response from AI."
      });
    }

    return res.status(200).json({
      result: answer
    });

  } catch (err) {
    console.error("GarageGPT API error:", err);
    return res.status(500).json({
      error: "Something went wrong talking to the AI."
    });
  }
}
