import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL  = 'https://tqrijptldafibiiosnzb.supabase.co'
const SUPABASE_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRxcmlqcHRsZGFmaWJpaW9zbnpiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0NTczMTUsImV4cCI6MjA5OTAzMzMxNX0.uW5cbdsKLH0k0uf5qvKS6Aoa8jzMNzbUce0uLWOckJ4'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)