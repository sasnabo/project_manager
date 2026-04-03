export function buildTaskTree(tasks: any[]) {
    const taskMap = new Map();
    const roots: any[] = [];

    // タスクをマップに格納
    tasks.forEach(task => {
        taskMap.set(task.id, { ...task, children: [] });
    });

    // 親子関係を構築
    tasks.forEach(task => {
        if (task.parentId) {
            const parent = taskMap.get(task.parentId);
            if (parent) {
                parent.children.push(taskMap.get(task.id));
            }
        } else {
            roots.push(taskMap.get(task.id));
        }
    });

    return roots;
}