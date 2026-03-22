const path = require('path');
const fs = require('fs');
const Report = require('../models/Report');
const { uploadReport } = require('../middleware/upload');

exports.getReports = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const reports = await Report.find({ patientId }).sort({ date: -1 });
    res.json({ success: true, data: reports, total: reports.length });
  } catch (err) { next(err); }
};

exports.uploadReportFile = (req, res, next) => {
  uploadReport(req, res, async (err) => {
    if (err) return next(err);
    try {
      const { patientId } = req.params;
      const { name, type, doctorName } = req.body;
      if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded.' });

      const report = await Report.create({
        patientId,
        name: name || req.file.originalname,
        type: type || 'Lab Report',
        doctorName: doctorName || '',
        filePath: req.file.path,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        status: 'ready',
      });
      res.status(201).json({ success: true, message: 'Report uploaded.', data: report });
    } catch (e) { next(e); }
  });
};

exports.serveReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.reportId);
    if (!report) return res.status(404).json({ success: false, error: 'Report not found.' });
    if (req.user.role !== 'admin' && report.patientId !== req.user.patientId) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    if (!report.filePath || !fs.existsSync(report.filePath)) {
      return res.status(404).json({ success: false, error: 'File not found on server.' });
    }
    const isDownload = req.query.download === 'true';
    res.setHeader('Content-Type', report.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${isDownload ? 'attachment' : 'inline'}; filename="${report.fileName}"`);
    fs.createReadStream(report.filePath).pipe(res);
  } catch (err) { next(err); }
};

exports.deleteReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.reportId);
    if (!report) return res.status(404).json({ success: false, error: 'Report not found.' });
    if (req.user.role !== 'admin' && report.patientId !== req.user.patientId) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    if (report.filePath && fs.existsSync(report.filePath)) {
      fs.unlinkSync(report.filePath);
    }
    await report.deleteOne();
    res.json({ success: true, message: 'Report deleted.' });
  } catch (err) { next(err); }
};
