let csrfToken = '';
let csrfHeader = '';


function loadCsrf() {
    const tokenMeta = document.querySelector('meta[name="_csrf"]');
    const headerMeta = document.querySelector('meta[name="_csrf_header"]');
    if (tokenMeta && headerMeta) {
        csrfToken = tokenMeta.getAttribute('content');
        csrfHeader = headerMeta.getAttribute('content');
    }
}


async function loadUsersTable() {
    try {
        const response = await fetch('/api/users');
        if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status}`);
        const users = await response.json();


        window.allUsers = users;

        const tbody = document.getElementById('users-table-body');
        if (!tbody) return;

        const rows = users.map(user => {
            const roles = user.authorities.map(r => r.name).join(', ');
            return `
                <tr data-user-id="${user.id}">
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.age}</td>
                    <td>${user.email}</td>
                    <td>${roles}</td>
                    <td><button class="btn btn-info btn-sm edit-btn">Edit</button></td>
                    <td><button class="btn btn-danger btn-sm delete-btn">Delete</button></td>
                </tr>
            `;
        });
        tbody.innerHTML = rows.join('');
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        const tbody = document.getElementById('users-table-body');
        if (tbody) tbody.innerHTML = '<tr><td colspan="7">Ошибка загрузки данных</td></tr>';
    }
}


function openEditModal(userId) {
    const user = window.allUsers?.find(u => u.id == userId);
    if (!user) return;

    document.getElementById('edit-user-id').value = user.id;
    document.getElementById('edit-name').value = user.name;
    document.getElementById('edit-username').value = user.username;
    document.getElementById('edit-age').value = user.age;
    document.getElementById('edit-email').value = user.email;
    document.getElementById('edit-password').value = '';

    const select = document.getElementById('edit-roles');
    if (select) {
        for (let option of select.options) {
            option.selected = user.authorities.some(r => r.id == option.value);
        }
    }

    $('#editModal').modal('show');
}


function openDeleteModal(userId) {
    const user = window.allUsers?.find(u => u.id == userId);
    if (!user) return;

    document.getElementById('delete-user-id').value = user.id;
    document.getElementById('delete-id').value = user.id;
    document.getElementById('delete-name').value = user.name;
    document.getElementById('delete-username').value = user.username;
    document.getElementById('delete-age').value = user.age;
    document.getElementById('delete-email').value = user.email;

    const select = document.getElementById('delete-roles');
    if (select) {
        for (let option of select.options) {
            option.selected = user.authorities.some(r => r.id == option.value);
        }
    }

    $('#deleteModal').modal('show');
}


async function submitEditForm(event) {
    event.preventDefault();
    const id = document.getElementById('edit-user-id').value;
    const data = {
        id: id,
        name: document.getElementById('edit-name').value,
        username: document.getElementById('edit-username').value,
        age: document.getElementById('edit-age').value,
        email: document.getElementById('edit-email').value,
        password: document.getElementById('edit-password').value,
        authorities: Array.from(document.getElementById('edit-roles').selectedOptions)
            .map(opt => ({ id: opt.value, name: opt.textContent }))
    };
    if (!data.password) {
        delete data.password;
    }

    try {
        const response = await fetch(`/api/users/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                [csrfHeader]: csrfToken
            },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error(await response.text());
        $('#editModal').modal('hide');
        loadUsersTable();
    } catch (error) {
        console.error('Ошибка обновления:', error);
        alert('Ошибка обновления: ' + error.message);
    }
}


async function submitDelete() {
    const id = document.getElementById('delete-user-id').value;
    try {
        const response = await fetch(`/api/users/${id}`, {
            method: 'DELETE',
            headers: { [csrfHeader]: csrfToken }
        });
        if (!response.ok) throw new Error(await response.text());
        $('#deleteModal').modal('hide');
        loadUsersTable();
    } catch (error) {
        console.error('Ошибка удаления:', error);
        alert('Не удалось удалить пользователя: ' + error.message);
    }
}


document.addEventListener('DOMContentLoaded', () => {
    loadCsrf();
    loadUsersTable();


    document.getElementById('users-table-body').addEventListener('click', (event) => {
        const btn = event.target.closest('button');
        if (!btn) return;
        const row = btn.closest('tr');
        if (!row) return;
        const userId = row.getAttribute('data-user-id');

        if (btn.classList.contains('edit-btn')) {
            openEditModal(userId);
        } else if (btn.classList.contains('delete-btn')) {
            openDeleteModal(userId);
        }
    });


    document.getElementById('save-edit-btn')?.addEventListener('click', submitEditForm);
    document.getElementById('confirm-delete-btn')?.addEventListener('click', submitDelete);


    document.getElementById('create-user-btn')?.addEventListener('click', async () => {
        const form = document.getElementById('new-user-form');

        const formData = new FormData(form);

        const password = formData.get('password');
        if (!password || password.trim() === '') {
            alert('Password must not be empty!');
            return;
        }
        const user = {
            name: formData.get('name'),
            username: formData.get('username'),
            age: formData.get('age'),
            email: formData.get('email'),
            password: password,
            authorities: Array.from(form.querySelector('select[name="roles"]').selectedOptions)
                .map(opt => ({ id: opt.value }))
        };

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    [csrfHeader]: csrfToken
                },
                body: JSON.stringify(user)
            });

            if (!response.ok) {
                const msg = await response.text();
                throw new Error(msg || response.statusText);
            }


            form.reset();

            $('#users-tab').tab('show');
            loadUsersTable();
        } catch (error) {
            console.error('Ошибка создания пользователя:', error);
            alert('Не удалось создать пользователя: ' + error.message);
        }
    });
});