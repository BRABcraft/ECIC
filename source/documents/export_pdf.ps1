# Embeds the Inter font in the Word files and exports each one to PDF. Needs Microsoft Word.
$docs = Join-Path $PSScriptRoot '..\..\documents' | Resolve-Path
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    foreach ($file in Get-ChildItem "$docs\*.docx") {
        $doc = $word.Documents.Open($file.FullName)
        $doc.EmbedTrueTypeFonts = $true
        $doc.Save()
        $pdf = [IO.Path]::ChangeExtension($file.FullName, '.pdf')
        # 17 = PDF; last arguments: bookmarks from headings, tagged for accessibility
        $doc.ExportAsFixedFormat($pdf, 17, $false, 0, 0, 1, 1, 0, $true, $true, 1, $true)
        '{0}: {1} pages' -f $file.Name, $doc.ComputeStatistics(2)
        $doc.Close(0)
    }
} finally { $word.Quit() }
