interface Column<T> {
    key: keyof T;
    header: string;
    render?: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    rows: T[];
    getRowId: (row: T) => string;
    emptyMessage?: string;
}

export function DataTable<T>({
    columns,
    rows,
    getRowId,
    emptyMessage = 'No data available',
}: DataTableProps<T>) {
    if (rows.length === 0) {
        return <p>{emptyMessage}</p>;
    }

    return (
        <table>
            <thead>
                <tr>
                    {columns.map((col) => (
                        <th
                            key={String(col.key)}
                            scope='col'
                        >
                            {col.header}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={getRowId(row)}>
                        {columns.map((col) => (
                            <td key={String(col.key)}>
                                {col.render ? col.render(row) : String(row[col.key])}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
