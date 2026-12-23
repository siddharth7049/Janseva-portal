import { supabase } from '@/lib/supabase';

export async function seedIfEmpty(): Promise<void> {
  try {
    const { count, error } = await supabase
      .from('grievances')
      .select('*', { count: 'exact', head: true });

    if (error || (count !== null && count > 0)) return;

    await supabase.from('citizens').upsert(
      {
        full_name: 'Demo Citizen (Yelahanka)',
        phone: '9876543210',
        email: 'citizen.demo@janseva.gov.in',
      },
      { onConflict: 'phone' }
    );

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const initialGrievances = [
      {
        tracking_id: 'JSV-2026-0001',
        full_name: 'Raghavendra Kulkarni',
        contact: 'raghav.k@example.com',
        phone: '',
        email: 'raghav.k@example.com',
        category: 'Roads & Potholes',
        department: 'BBMP Road Infrastructure & Major Roads Wing',
        location_text: 'Yelahanka New Town 4th Phase, Bengaluru',
        pincode: '560064',
        latitude: 13.1021,
        longitude: 77.5842,
        description: 'Deep crater-sized pothole near the main bus stop causing two-wheeler skids every evening.',
        language: 'en',
        status: 'In Progress',
        urgency: 'High',
        urgency_score: 76,
        sla_days: 4,
        ward: 'Yelahanka Zone',
        assigned_officer: 'Er. Pradeep Nair',
        upvotes: 14,
        created_at: new Date(now - 2 * dayMs).toISOString(),
        updated_at: new Date(now - 1 * dayMs).toISOString(),
      },
      {
        tracking_id: 'JSV-2026-0002',
        full_name: 'Meenakshi Sundaram',
        contact: 'meenakshi.s@example.com',
        phone: '',
        email: 'meenakshi.s@example.com',
        category: 'Electricity & Streetlights',
        department: 'BESCOM Urban Lighting & Power Grid',
        location_text: 'Yelahanka Old Town, Near Railway Station',
        pincode: '560064',
        latitude: 13.1007,
        longitude: 77.5963,
        description: 'Exposed live wire hanging low from electric pole outside government school gate.',
        language: 'en',
        status: 'Pending',
        urgency: 'Critical',
        urgency_score: 95,
        sla_days: 2,
        ward: 'Yelahanka Zone',
        assigned_officer: null,
        upvotes: 23,
        created_at: new Date(now - 1 * dayMs).toISOString(),
        updated_at: new Date(now - 1 * dayMs).toISOString(),
      },
      {
        tracking_id: 'JSV-2026-0003',
        full_name: 'Arjun Hegde',
        contact: 'arjun.hegde@example.com',
        phone: '',
        email: 'arjun.hegde@example.com',
        category: 'Water Supply',
        department: 'BWSSB Water Supply & Distribution Division',
        location_text: 'Jakkur Main Road, Yelahanka Zone',
        pincode: '560064',
        latitude: 13.0855,
        longitude: 77.6012,
        description: 'No Cauvery water supply for the entire street for 5 days due to main valve leak.',
        language: 'en',
        status: 'Resolved',
        urgency: 'High',
        urgency_score: 78,
        sla_days: 4,
        ward: 'Yelahanka Zone',
        assigned_officer: 'Jr. Eng. Kavya Menon',
        resolution_remark: 'Replaced damaged 6-inch sluice valve and restored normal pressure.',
        upvotes: 9,
        created_at: new Date(now - 6 * dayMs).toISOString(),
        updated_at: new Date(now - 3 * dayMs).toISOString(),
      },
    ];

    await supabase.from('grievances').insert(initialGrievances);
  } catch {
    // Ignore seed errors if Supabase env is not yet configured
  }
}
