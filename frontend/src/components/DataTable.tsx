import type { ParsedData } from '../utils/fileParsers';

interface DataTableProps {
    data: ParsedData;
    maxRows?: number;
}

const DataTable = ({ data, maxRows = 10 }: DataTableProps) => {
    if (data.length === 0) return <p>No data to display.</p>;

    const columns = Object.keys(data[0]);
    const rows = data.slice(0, maxRows);

    return (
        <div className="data-table-wrapper">
            <table className="data-table">
                <thead>
                    <tr>
                        {columns.map((col) => (
                            <th key={col}>{col}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i}>
                            {columns.map((col) => (
                                <td key={col}>{String(row[col] ?? '')}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default DataTable;
