// Task Manager behavior

(function () {
	/**
	 * Utilities
	 */
	function formatDueDateForDisplay(dateString) {
		if (!dateString) return '';
		const date = new Date(dateString + 'T00:00:00');
		if (isNaN(date.getTime())) return '';
		const options = { year: 'numeric', month: 'short', day: 'numeric' };
		return date.toLocaleDateString(undefined, options);
	}

	function animateCardEntrance(element) {
		// Use CSS keyframes via class for consistency
		requestAnimationFrame(() => {
			element.classList.add('task--enter');
			function cleanup() {
				element.classList.remove('task--enter');
				element.removeEventListener('animationend', cleanup);
			}
			element.addEventListener('animationend', cleanup);
		});
	}

	function createTaskElement({ title, dueDate, completed }) {
		const li = document.createElement('li');
		li.className = 'task';
		li.setAttribute('data-status', completed ? 'completed' : 'pending');

		const main = document.createElement('div');
		main.className = 'task-main';

		// Header row with checkbox + title
		const headerRow = document.createElement('div');
		headerRow.className = 'task-header';

		const checkbox = document.createElement('input');
		checkbox.type = 'checkbox';
		checkbox.className = 'complete-checkbox';
		checkbox.checked = !!completed;
		checkbox.setAttribute('aria-label', 'Toggle completed');

		const titleSpan = document.createElement('span');
		titleSpan.className = 'task-title';
		titleSpan.textContent = title;

		headerRow.appendChild(checkbox);
		headerRow.appendChild(titleSpan);

		const due = document.createElement('time');
		due.className = 'task-due';
		if (dueDate) {
			due.setAttribute('datetime', dueDate);
			due.textContent = 'Due: ' + formatDueDateForDisplay(dueDate);
		} else {
			due.textContent = 'No due date';
		}

		const status = document.createElement('span');
		status.className = 'task-status';
		status.textContent = completed ? 'Status: Completed' : 'Status: Not completed';

		main.appendChild(headerRow);
		main.appendChild(due);
		main.appendChild(status);

		const actions = document.createElement('div');
		actions.className = 'task-actions';

		// Edit button
		const editBtn = document.createElement('button');
		editBtn.type = 'button';
		editBtn.className = 'edit-btn';
		editBtn.textContent = 'Edit';
		editBtn.setAttribute('aria-label', 'Edit task');

		// Delete button
		const deleteBtn = document.createElement('button');
		deleteBtn.type = 'button';
		deleteBtn.className = 'delete-btn';
		deleteBtn.setAttribute('aria-label', 'Delete task');
		deleteBtn.textContent = 'Delete';

		// Ensure order: Edit then Delete
		actions.appendChild(editBtn);
		actions.appendChild(deleteBtn);

		li.appendChild(main);
		li.appendChild(actions);

		return li;
	}

	function setTaskCompletion(taskItem, completed) {
		const newStatus = completed ? 'completed' : 'pending';
		taskItem.setAttribute('data-status', newStatus);

		const statusEl = taskItem.querySelector('.task-status');
		if (statusEl) {
			statusEl.textContent = completed ? 'Status: Completed' : 'Status: Not completed';
		}

		const checkbox = taskItem.querySelector('.complete-checkbox');
		if (checkbox) {
			checkbox.checked = !!completed;
		}
	}

	function enterEditMode(taskItem) {
		const titleSpan = taskItem.querySelector('.task-title');
		const dueTime = taskItem.querySelector('.task-due');
		if (!titleSpan || !dueTime) return;

		// Extract current values
		const currentTitle = titleSpan.textContent || '';
		const currentDueAttr = dueTime.getAttribute('datetime') || '';

		// Build inputs
		const titleInput = document.createElement('input');
		titleInput.type = 'text';
		titleInput.value = currentTitle;
		titleInput.className = 'edit-title-input';

		const dueInput = document.createElement('input');
		dueInput.type = 'date';
		dueInput.value = currentDueAttr;
		dueInput.className = 'edit-due-input';

		// Replace display with inputs
		titleSpan.replaceWith(titleInput);
		dueTime.replaceWith(dueInput);

		// Change Edit button to Save/Cancel set
		const actions = taskItem.querySelector('.task-actions');
		if (!actions) return;
		const editBtn = actions.querySelector('.edit-btn');
		if (!editBtn) return;

		// Temporarily hide Edit and add Save/Cancel
		editBtn.style.display = 'none';

		const saveBtn = document.createElement('button');
		saveBtn.type = 'button';
		saveBtn.className = 'save-btn';
		saveBtn.textContent = 'Save';

		const cancelBtn = document.createElement('button');
		cancelBtn.type = 'button';
		cancelBtn.className = 'cancel-btn';
		cancelBtn.textContent = 'Cancel';

		// Insert before delete to keep positions
		const deleteBtn = actions.querySelector('.delete-btn');
		if (deleteBtn) {
			actions.insertBefore(saveBtn, deleteBtn);
			actions.insertBefore(cancelBtn, deleteBtn);
		} else {
			actions.appendChild(saveBtn);
			actions.appendChild(cancelBtn);
		}

		// Focus title
		titleInput.focus();
		// Simple UX: Enter saves, Escape cancels
		titleInput.addEventListener('keydown', function (ev) {
			if (ev.key === 'Enter') {
				saveEdits(taskItem);
			}
			if (ev.key === 'Escape') {
				cancelEdits(taskItem);
			}
		});
		dueInput.addEventListener('keydown', function (ev) {
			if (ev.key === 'Enter') {
				saveEdits(taskItem);
			}
			if (ev.key === 'Escape') {
				cancelEdits(taskItem);
			}
		});
	}

	function saveEdits(taskItem) {
		const titleInput = taskItem.querySelector('.edit-title-input');
		const dueInput = taskItem.querySelector('.edit-due-input');
		if (!titleInput || !dueInput) return;

		const newTitle = String(titleInput.value || '').trim();
		const newDue = String(dueInput.value || '').trim();

		const titleSpan = document.createElement('span');
		titleSpan.className = 'task-title';
		titleSpan.textContent = newTitle || 'Untitled task';

		const dueTime = document.createElement('time');
		dueTime.className = 'task-due';
		if (newDue) {
			dueTime.setAttribute('datetime', newDue);
			dueTime.textContent = 'Due: ' + formatDueDateForDisplay(newDue);
		} else {
			dueTime.textContent = 'No due date';
		}

		// Replace inputs with display nodes
		titleInput.replaceWith(titleSpan);
		dueInput.replaceWith(dueTime);

		// Remove Save/Cancel, restore Edit
		const actions = taskItem.querySelector('.task-actions');
		if (!actions) return;
		const saveBtn = actions.querySelector('.save-btn');
		const cancelBtn = actions.querySelector('.cancel-btn');
		const editBtn = actions.querySelector('.edit-btn');
		if (saveBtn) saveBtn.remove();
		if (cancelBtn) cancelBtn.remove();
		if (editBtn) editBtn.style.display = '';

		// After editing, re-apply filters to reflect changes
		applyFilters();
	}

	function cancelEdits(taskItem) {
		const titleInput = taskItem.querySelector('.edit-title-input');
		const dueInput = taskItem.querySelector('.edit-due-input');
		if (!titleInput || !dueInput) return;

		// Recreate display from original inputs' default values
		const originalTitle = titleInput.defaultValue || 'Untitled task';
		const originalDue = dueInput.defaultValue || '';

		const titleSpan = document.createElement('span');
		titleSpan.className = 'task-title';
		titleSpan.textContent = originalTitle;

		const dueTime = document.createElement('time');
		dueTime.className = 'task-due';
		if (originalDue) {
			dueTime.setAttribute('datetime', originalDue);
			dueTime.textContent = 'Due: ' + formatDueDateForDisplay(originalDue);
		} else {
			dueTime.textContent = 'No due date';
		}

		titleInput.replaceWith(titleSpan);
		dueInput.replaceWith(dueTime);

		const actions = taskItem.querySelector('.task-actions');
		if (!actions) return;
		const saveBtn = actions.querySelector('.save-btn');
		const cancelBtn = actions.querySelector('.cancel-btn');
		const editBtn = actions.querySelector('.edit-btn');
		if (saveBtn) saveBtn.remove();
		if (cancelBtn) cancelBtn.remove();
		if (editBtn) editBtn.style.display = '';
	}

	function upgradeExistingTasks(container) {
		const items = container.querySelectorAll('li.task');
		items.forEach((item) => {
			// ensure status
			if (!item.querySelector('.task-status')) {
				const main = item.querySelector('.task-main');
				if (main) {
					const status = document.createElement('span');
					status.className = 'task-status';
					const isCompleted = item.getAttribute('data-status') === 'completed';
					status.textContent = isCompleted ? 'Status: Completed' : 'Status: Not completed';
					main.appendChild(status);
				}
			}

			// Ensure header row exists
			const main = item.querySelector('.task-main') || (() => {
				const m = document.createElement('div');
				m.className = 'task-main';
				item.insertBefore(m, item.firstChild);
				return m;
			})();
			let header = item.querySelector('.task-header');
			if (!header) {
				header = document.createElement('div');
				header.className = 'task-header';
				const title = item.querySelector('.task-title') || document.createElement('span');
				if (!title.classList.contains('task-title')) {
					title.className = 'task-title';
					title.textContent = 'Untitled task';
				}
				header.appendChild(title);
				main.insertBefore(header, main.firstChild);
			}

			// Move or add checkbox next to title
			let checkbox = item.querySelector('.complete-checkbox');
			if (!checkbox) {
				checkbox = document.createElement('input');
				checkbox.type = 'checkbox';
				checkbox.className = 'complete-checkbox';
			}
			checkbox.checked = item.getAttribute('data-status') === 'completed';
			if (checkbox.parentElement !== header) {
				header.insertBefore(checkbox, header.firstChild);
			}

			// Ensure actions exist
			let actions = item.querySelector('.task-actions');
			if (!actions) {
				actions = document.createElement('div');
				actions.className = 'task-actions';
				item.appendChild(actions);
			}

			// Remove any complete button
			Array.from(actions.querySelectorAll('.complete-btn')).forEach((el) => el.remove());

			// Ensure Edit and Delete, in that order (Edit first)
			let editBtn = actions.querySelector('.edit-btn');
			if (!editBtn) {
				editBtn = document.createElement('button');
				editBtn.type = 'button';
				editBtn.className = 'edit-btn';
				editBtn.textContent = 'Edit';
			}
			let deleteBtn = actions.querySelector('.delete-btn');
			if (!deleteBtn) {
				deleteBtn = document.createElement('button');
				deleteBtn.type = 'button';
				deleteBtn.className = 'delete-btn';
				deleteBtn.textContent = 'Delete';
			}
			// Clear and append in order
			Array.from(actions.children).forEach((child) => child.remove());
			actions.appendChild(editBtn);
			actions.appendChild(deleteBtn);
		});
	}

	// FILTERING
	function parseDate(value) {
		if (!value) return null;
		const d = new Date(value + 'T00:00:00');
		return isNaN(d.getTime()) ? null : d;
	}

	function applyFilters() {
		const list = document.getElementById('tasks');
		if (!list) return;

		const searchInput = document.getElementById('filter-search');
		const statusSelect = document.getElementById('filter-status');
		const fromInput = document.getElementById('filter-from');
		const toInput = document.getElementById('filter-to');

		const q = (searchInput && searchInput.value || '').trim().toLowerCase();
		const status = statusSelect ? statusSelect.value : 'pending';
		const fromDate = parseDate(fromInput && fromInput.value);
		const toDate = parseDate(toInput && toInput.value);

		const items = list.querySelectorAll('li.task');
		items.forEach((item) => {
			const title = (item.querySelector('.task-title')?.textContent || '').toLowerCase();
			const itemStatus = item.getAttribute('data-status') || 'pending';
			const dueAttr = item.querySelector('.task-due')?.getAttribute('datetime') || '';
			const due = parseDate(dueAttr);

			let visible = true;

			// Default behavior now: show only pending
			if (status === 'pending') visible = itemStatus === 'pending';
			if (status === 'completed') visible = itemStatus === 'completed';
			if (status === 'all') visible = true;
			if (status === 'default') {
				visible = itemStatus !== 'completed';
			}

			if (q && !title.includes(q)) visible = false;
			if (fromDate && (!due || due < fromDate)) visible = false;
			if (toDate && (!due || due > toDate)) visible = false;

			item.style.display = visible ? '' : 'none';
		});
	}

	function focusFirstVisibleMatch() {
		const list = document.getElementById('tasks');
		if (!list) return;
		const first = Array.from(list.querySelectorAll('li.task')).find((el) => el.style.display !== 'none');
		if (first) {
			first.scrollIntoView({ behavior: 'smooth', block: 'center' });
			first.classList.add('task--enter');
			setTimeout(() => first.classList.remove('task--enter'), 500);
		}
	}

	document.addEventListener('DOMContentLoaded', function () {
		const form = document.getElementById('task-form');
		const titleInput = document.getElementById('task-title');
		const dueInput = document.getElementById('task-due');
		const list = document.getElementById('tasks');

		if (!form || !titleInput || !dueInput || !list) return;

		// Upgrade static/example tasks
		upgradeExistingTasks(list);

		form.addEventListener('submit', function (e) {
			e.preventDefault();

			const title = String(titleInput.value || '').trim();
			const dueDate = String(dueInput.value || '').trim();

			if (!title) {
				titleInput.focus();
				return;
			}

			const taskEl = createTaskElement({ title, dueDate, completed: false });

			// Prepend newest task
			list.insertBefore(taskEl, list.firstChild);

			// Animate entrance with CSS keyframes
			animateCardEntrance(taskEl);

			// Reset form
			form.reset();
			titleInput.focus();

			// Re-apply filters so item visibility matches current settings
			applyFilters();
		});

		// Event delegation for actions
		list.addEventListener('click', function (e) {
			const target = e.target;
			if (!(target instanceof HTMLElement)) return;

			const taskItem = target.closest('li.task');
			if (!taskItem) return;

			if (target.classList.contains('edit-btn')) {
				enterEditMode(taskItem);
				return;
			}

			if (target.classList.contains('save-btn')) {
				saveEdits(taskItem);
				return;
			}

			if (target.classList.contains('cancel-btn')) {
				cancelEdits(taskItem);
				return;
			}

			if (target.classList.contains('delete-btn')) {
				// Animate exit, then remove
				taskItem.classList.add('task--exit');
				const handle = () => {
					taskItem.removeEventListener('animationend', handle);
					taskItem.remove();
					applyFilters();
				};
				taskItem.addEventListener('animationend', handle);
				return;
			}
		});

		// Delegated change for checkbox
		list.addEventListener('change', function (e) {
			const target = e.target;
			if (!(target instanceof HTMLElement)) return;
			if (target.classList.contains('complete-checkbox')) {
				const taskItem = target.closest('li.task');
				if (!taskItem) return;
				setTaskCompletion(taskItem, target.checked);
				applyFilters();
			}
		});

		// Filters listeners
		const searchInput = document.getElementById('filter-search');
		const searchBtn = document.getElementById('filter-search-btn');
		const statusSelect = document.getElementById('filter-status');
		const fromInput = document.getElementById('filter-from');
		const toInput = document.getElementById('filter-to');
		const clearBtn = document.getElementById('filters-clear');

		if (searchInput) searchInput.addEventListener('input', applyFilters);
		if (statusSelect) statusSelect.addEventListener('change', applyFilters);
		if (fromInput) fromInput.addEventListener('change', applyFilters);
		if (toInput) toInput.addEventListener('change', applyFilters);
		if (clearBtn) clearBtn.addEventListener('click', function () {
			if (searchInput) searchInput.value = '';
			if (statusSelect) statusSelect.value = 'pending';
			if (fromInput) fromInput.value = '';
			if (toInput) toInput.value = '';
			applyFilters();
		});

		if (searchBtn) {
			searchBtn.addEventListener('click', function () {
				applyFilters();
				focusFirstVisibleMatch();
			});
		}

		if (searchInput) {
			searchInput.addEventListener('keydown', function (ev) {
				if (ev.key === 'Enter') {
					ev.preventDefault();
					if (searchBtn) searchBtn.click(); else { applyFilters(); focusFirstVisibleMatch(); }
				}
			});
		}

		// Initial filter pass (based on current select default)
		applyFilters();
	});
})();
