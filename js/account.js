
(() => {

    const $ = s => document.querySelector(s),
        db = window.ppSupabase,
        money = n => window.ppMoney(n);

    async function start() {

        if (!db) {
            alert(window.ppSetupError || 'Database not configured');
            location.href = 'auth.html';
            return;
        }

        const { data: { session } } = await db.auth.getSession();

        if (!session) {
            location.href = 'auth.html';
            return;
        }

        const { data: admin } = await db
            .from('admin_users')
            .select('user_id')
            .eq('user_id', session.user.id)
            .maybeSingle();

        if (admin) {
            location.href = 'admin/index.html';
            return;
        }

        const { data: profile } = await db
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();

        const f = $('#profileForm');

        f.elements.full_name.value =
            profile?.full_name || session.user.user_metadata?.full_name || '';

        f.elements.phone.value = profile?.phone || '';
        f.elements.address.value = profile?.address || '';

        $('#welcomeName').textContent =
            'Welcome, ' + (f.elements.full_name.value || session.user.email) + '!';

        const { data: orders, error } = await db
            .from('orders')
            .select('*')
            .eq('user_id', session.user.id)
            .order('created_at', { ascending: false });

        $('#customerOrders').innerHTML = error
            ? error.message
            : (
                orders?.length
                    ? '<table><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>' +
                    orders.map(o =>
                        `<tr>
                            <td>#${o.id}</td>
                            <td>${new Date(o.created_at).toLocaleDateString()}</td>
                            <td>${(o.items || []).map(i => `${safe(i.name)} × ${i.qty}`).join('<br>')}</td>
                            <td>${money(o.total)}</td>
                            <td>${safe(o.status)}</td>
                        </tr>`
                    ).join('') +
                    '</tbody></table>'
                    : '<p>No orders yet. Your next pretty pick is waiting ♡</p>'
            );

    }

    function safe(s) {

        return String(s ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));

    }

    $('#profileForm').addEventListener('submit', async e => {

        e.preventDefault();

        const { data: { user } } = await db.auth.getUser(),
            f = e.target;

        const { error } = await db
            .from('profiles')
            .upsert({
                id: user.id,
                full_name: f.elements.full_name.value,
                phone: f.elements.phone.value,
                address: f.elements.address.value
            });

        $('#profileMessage').textContent =
            error ? error.message : 'Your details have been saved.';

        $('#profileMessage').classList.toggle('error', !!error);

    });

    $('#customerLogout').onclick = async () => {

        await db.auth.signOut();
        location.href = 'index.html';

    };

    start();

})();
