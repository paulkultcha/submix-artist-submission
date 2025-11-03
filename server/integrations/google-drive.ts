import { google } from 'googleapis';
import { Readable } from 'stream';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-drive',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Drive not connected');
  }
  return accessToken;
}

export async function getUncachableGoogleDriveClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.drive({ version: 'v3', auth: oauth2Client });
}

export async function uploadImageToDrive(
  fileName: string,
  fileBuffer: Buffer,
  mimeType: string,
  instructorName: string
): Promise<string> {
  const drive = await getUncachableGoogleDriveClient();

  // Get or create the parent folder
  const parentFolderName = process.env.GOOGLE_DRIVE_PARENT_FOLDER_NAME || 'Submix Course Submissions';
  
  // Search for the parent folder
  const parentFolderQuery = `name='${parentFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const parentFolderResponse = await drive.files.list({
    q: parentFolderQuery,
    fields: 'files(id, name)',
    spaces: 'drive'
  });

  let parentFolderId: string;

  if (parentFolderResponse.data.files && parentFolderResponse.data.files.length > 0) {
    // Use existing parent folder
    parentFolderId = parentFolderResponse.data.files[0].id!;
  } else {
    // Create the parent folder
    const parentFolderMetadata = {
      name: parentFolderName,
      mimeType: 'application/vnd.google-apps.folder'
    };

    const parentFolder = await drive.files.create({
      requestBody: parentFolderMetadata,
      fields: 'id'
    });

    parentFolderId = parentFolder.data.id!;
  }

  // Create instructor folder name with date (YYYY-MM-DD format for sorting)
  const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const sanitizedInstructorName = instructorName.replace(/[^a-zA-Z0-9\s-]/g, '').trim();
  const folderName = `${currentDate} - ${sanitizedInstructorName}`;
  
  // Search for existing folder with this exact name in the parent folder
  const folderQuery = `name='${folderName}' and '${parentFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const folderResponse = await drive.files.list({
    q: folderQuery,
    fields: 'files(id, name)',
    spaces: 'drive'
  });

  let folderId: string;

  if (folderResponse.data.files && folderResponse.data.files.length > 0) {
    // Use existing folder if found
    folderId = folderResponse.data.files[0].id!;
  } else {
    // Create new folder inside the parent folder
    const folderMetadata = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId]
    };

    const folder = await drive.files.create({
      requestBody: folderMetadata,
      fields: 'id'
    });

    folderId = folder.data.id!;
  }

  // Upload the file to the folder
  const fileMetadata = {
    name: fileName,
    parents: [folderId]
  };

  const media = {
    mimeType: mimeType,
    body: Readable.from(fileBuffer)
  };

  const file = await drive.files.create({
    requestBody: fileMetadata,
    media: media,
    fields: 'id, webViewLink, webContentLink'
  });

  // Make the file publicly accessible
  await drive.permissions.create({
    fileId: file.data.id!,
    requestBody: {
      role: 'reader',
      type: 'anyone'
    }
  });

  // Return the web view link
  return file.data.webViewLink || `https://drive.google.com/file/d/${file.data.id}/view`;
}
