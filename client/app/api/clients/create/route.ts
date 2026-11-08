import { executeQuery } from "@/lib/oracle"
import { hashPassword } from "@/lib/password"
import { NextRequest, NextResponse } from "next/server"
import oracledb from "oracledb"

export async function POST(req: NextRequest) {
  try {
    const { name, company, contact, email, phone, password, status } = await req.json()

    if (!name || !company || !email || !password) {
      return NextResponse.json({ error: "Name, company, email and password are required." }, { status: 400 })
    }

    const result = await executeQuery<{ p_client_id: number; p_success: number; p_message: string }>(
      `BEGIN create_client(:p_name, :p_company, :p_contact_name, :p_email, :p_phone, :p_password, :p_status, :p_client_id, :p_success, :p_message); END;`,
      {
        p_name: name,
        p_company: company,
        p_contact_name: contact || name,
        p_email: email,
        p_phone: phone || "",
        p_password: await hashPassword(password),
        p_status: status || "Active",
        p_client_id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        p_success: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        p_message: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 200 },
      },
    )

    if (result?.p_success === 1) {
      return NextResponse.json({ success: true, clientId: result.p_client_id }, { status: 201 })
    }
    return NextResponse.json({ error: result?.p_message || "Couldn't create the client." }, { status: 400 })
  } catch (error) {
    console.error("Error creating client:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
