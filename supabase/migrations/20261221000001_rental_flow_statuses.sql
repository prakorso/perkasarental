-- Fase 8a (bagian 1): status baru alur sewa v2. Dipisah karena nilai enum baru tidak boleh dipakai dalam transaksi yang sama.
alter type public.booking_status add value if not exists 'docs_review';
alter type public.booking_status add value if not exists 'ready_for_handover';
alter type public.booking_status add value if not exists 'returned';
