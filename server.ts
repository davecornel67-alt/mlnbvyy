import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase credentials missing in backend. Please check your .env file.");
}

const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder"
);

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // API Routes
  
  // Patients
  app.get("/api/patients", async (req, res) => {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .order("name", { ascending: true });
    
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post("/api/patients", async (req, res) => {
    const { name, surname, id_number, cell_number, email, dob, address, balance } = req.body;
    const { data, error } = await supabase
      .from("patients")
      .insert([{ name, surname, id_number, cell_number, email, dob, address, balance: balance || 0 }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/patients/:id", async (req, res) => {
    const { name, surname, id_number, cell_number, email, dob, address, balance } = req.body;
    const { error } = await supabase
      .from("patients")
      .update({ name, surname, id_number, cell_number, email, dob, address, balance })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/patients/:id", async (req, res) => {
    const { error } = await supabase
      .from("patients")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Bookings
  app.get("/api/bookings", async (req, res) => {
    const { data, error } = await supabase
      .from("bookings")
      .select(`
        *,
        patients (name)
      `)
      .order("date", { ascending: false })
      .order("time", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    
    // Flatten the patient name for compatibility with frontend
    const formattedData = data.map(b => ({
      ...b,
      patient_name: (b as any).patients?.name
    }));
    
    res.json(formattedData);
  });

  app.post("/api/bookings", async (req, res) => {
    const { patient_id, date, time, reason } = req.body;
    const { data, error } = await supabase
      .from("bookings")
      .insert([{ patient_id, date, time, reason }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/bookings/:id", async (req, res) => {
    const { patient_id, date, time, reason, status } = req.body;
    const { error } = await supabase
      .from("bookings")
      .update({ patient_id, date, time, reason, status })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    const { error } = await supabase
      .from("bookings")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Inventory
  app.get("/api/inventory", async (req, res) => {
    const { data, error } = await supabase
      .from("inventory")
      .select("*");
    
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post("/api/inventory", async (req, res) => {
    const { item_name, description, quantity, cost_price, selling_price, markup, profit, supplier, category, image_url } = req.body;
    const { data, error } = await supabase
      .from("inventory")
      .insert([{ item_name, description, quantity, cost_price, selling_price, markup, profit, supplier, category, image_url }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/inventory/:id", async (req, res) => {
    const { item_name, description, quantity, cost_price, selling_price, markup, profit, supplier, category, image_url } = req.body;
    const { error } = await supabase
      .from("inventory")
      .update({ item_name, description, quantity, cost_price, selling_price, markup, profit, supplier, category, image_url })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/inventory/:id", async (req, res) => {
    const { error } = await supabase
      .from("inventory")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Consults
  app.get("/api/consults", async (req, res) => {
    const { data, error } = await supabase
      .from("consults")
      .select(`
        *,
        patients (name, surname)
      `)
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    
    const formattedData = data.map(c => ({
      ...c,
      patient_name: (c as any).patients ? `${(c as any).patients.name} ${(c as any).patients.surname}` : "Unknown"
    }));
    
    res.json(formattedData);
  });

  app.get("/api/consults/patient/:patientId", async (req, res) => {
    const { data, error } = await supabase
      .from("consults")
      .select("*")
      .eq("patient_id", req.params.patientId)
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post("/api/consults", async (req, res) => {
    const { patient_id, date, notes, diagnosis, treatment_plan } = req.body;
    const { data, error } = await supabase
      .from("consults")
      .insert([{ patient_id, date: date || new Date().toISOString(), notes, diagnosis, treatment_plan }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/consults/:id", async (req, res) => {
    const { patient_id, date, notes, diagnosis, treatment_plan } = req.body;
    const { error } = await supabase
      .from("consults")
      .update({ patient_id, date, notes, diagnosis, treatment_plan })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/consults/:id", async (req, res) => {
    const { error } = await supabase
      .from("consults")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Invoices
  app.get("/api/invoices", async (req, res) => {
    const { data, error } = await supabase
      .from("invoices")
      .select(`
        *,
        patients (name, surname)
      `)
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    
    const formattedData = data.map(i => ({
      ...i,
      patient_name: (i as any).patients ? `${(i as any).patients.name} ${(i as any).patients.surname}` : "Unknown"
    }));
    
    res.json(formattedData);
  });

  app.post("/api/invoices", async (req, res) => {
    const { patient_id, date, subtotal, vat_amount, discount, total_amount, items, status } = req.body;
    const { data, error } = await supabase
      .from("invoices")
      .insert([{ 
        patient_id, 
        date: date || new Date().toISOString(), 
        subtotal: subtotal || 0, 
        vat_amount: vat_amount || 0, 
        discount: discount || 0, 
        total_amount, 
        items, 
        status: status || 'pending' 
      }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/invoices/:id", async (req, res) => {
    const { patient_id, date, subtotal, vat_amount, discount, total_amount, items, status } = req.body;
    const { error } = await supabase
      .from("invoices")
      .update({ 
        patient_id, 
        date, 
        subtotal, 
        vat_amount, 
        discount, 
        total_amount, 
        items, 
        status 
      })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/invoices/:id", async (req, res) => {
    const { error } = await supabase
      .from("invoices")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Expenses
  app.get("/api/expenses", async (req, res) => {
    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post("/api/expenses", async (req, res) => {
    const { description, amount, category } = req.body;
    const { data, error } = await supabase
      .from("expenses")
      .insert([{ description, amount, category }])
      .select();
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ id: data[0].id });
  });

  app.put("/api/expenses/:id", async (req, res) => {
    const { description, amount, category } = req.body;
    const { error } = await supabase
      .from("expenses")
      .update({ description, amount, category })
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", req.params.id);
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // GRVs
  app.get("/api/grvs", async (req, res) => {
    const { data, error } = await supabase
      .from("grvs")
      .select("*")
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  });

  app.post("/api/grvs", async (req, res) => {
    const { date, supplier, items } = req.body;
    const grvItems = typeof items === 'string' ? JSON.parse(items) : items;

    // In Supabase, we can't easily do cross-table transactions from the client like better-sqlite3
    // We'll do it sequentially for now, or use an RPC if needed.
    // For simplicity, we'll do sequential calls.
    
    const { data: grvData, error: grvError } = await supabase
      .from("grvs")
      .insert([{ date: date || new Date().toISOString(), supplier, items: grvItems }])
      .select();
    
    if (grvError) return res.status(500).json({ error: grvError.message });

    // Update inventory stock
    for (const item of grvItems) {
      const { data: currentItem } = await supabase.from("inventory").select("quantity").eq("id", item.item_id).single();
      const currentQty = currentItem?.quantity || 0;
      await supabase.from("inventory").update({ quantity: currentQty + item.quantity }).eq("id", item.item_id);
    }

    res.json({ id: grvData[0].id });
  });

  app.put("/api/grvs/:id", async (req, res) => {
    const { date, supplier, items } = req.body;
    const newItems = typeof items === 'string' ? JSON.parse(items) : items;
    
    const { data: oldGrv, error: fetchError } = await supabase.from("grvs").select("*").eq("id", req.params.id).single();
    if (fetchError) return res.status(500).json({ error: fetchError.message });
    
    const oldItems = oldGrv.items;

    // Reverse old stock changes
    for (const item of oldItems) {
      const { data: currentItem } = await supabase.from("inventory").select("quantity").eq("id", item.item_id).single();
      const currentQty = currentItem?.quantity || 0;
      await supabase.from("inventory").update({ quantity: currentQty - item.quantity }).eq("id", item.item_id);
    }
    
    // Apply new stock changes
    for (const item of newItems) {
      const { data: currentItem } = await supabase.from("inventory").select("quantity").eq("id", item.item_id).single();
      const currentQty = currentItem?.quantity || 0;
      await supabase.from("inventory").update({ quantity: currentQty + item.quantity }).eq("id", item.item_id);
    }

    // Update GRV record
    const { error: updateError } = await supabase
      .from("grvs")
      .update({ date, supplier, items: newItems })
      .eq("id", req.params.id);
    
    if (updateError) return res.status(500).json({ error: updateError.message });
    res.json({ success: true });
  });

  app.delete("/api/grvs/:id", async (req, res) => {
    const { data: grv, error: fetchError } = await supabase.from("grvs").select("*").eq("id", req.params.id).single();
    if (fetchError) return res.status(500).json({ error: fetchError.message });
    
    const items = grv.items;

    // Reverse stock changes
    for (const item of items) {
      const { data: currentItem } = await supabase.from("inventory").select("quantity").eq("id", item.item_id).single();
      const currentQty = currentItem?.quantity || 0;
      await supabase.from("inventory").update({ quantity: currentQty - item.quantity }).eq("id", item.item_id);
    }

    // Delete GRV record
    const { error: deleteError } = await supabase
      .from("grvs")
      .delete()
      .eq("id", req.params.id);
    
    if (deleteError) return res.status(500).json({ error: deleteError.message });
    res.json({ success: true });
  });

  // Stock Adjustments
  app.get("/api/stock-adjustments", async (req, res) => {
    const { data, error } = await supabase
      .from("stock_adjustments")
      .select(`
        *,
        inventory (item_name)
      `)
      .order("date", { ascending: false });
    
    if (error) return res.status(500).json({ error: error.message });
    
    const formattedData = data.map(sa => ({
      ...sa,
      item_name: (sa as any).inventory?.item_name
    }));
    
    res.json(formattedData);
  });

  app.post("/api/stock-adjustments", async (req, res) => {
    const { item_id, quantity_change, reason, date } = req.body;

    const { data: saData, error: saError } = await supabase
      .from("stock_adjustments")
      .insert([{ item_id, quantity_change, reason, date: date || new Date().toISOString() }])
      .select();
    
    if (saError) return res.status(500).json({ error: saError.message });

    // Update inventory stock
    const { data: currentItem } = await supabase.from("inventory").select("quantity").eq("id", item_id).single();
    const currentQty = currentItem?.quantity || 0;
    await supabase.from("inventory").update({ quantity: currentQty + quantity_change }).eq("id", item_id);

    res.json({ id: saData[0].id });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
