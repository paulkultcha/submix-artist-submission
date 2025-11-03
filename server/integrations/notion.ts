import { Client } from '@notionhq/client';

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
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=notion',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Notion not connected');
  }
  return accessToken;
}

export async function getUncachableNotionClient() {
  const accessToken = await getAccessToken();
  return new Client({ auth: accessToken });
}

export async function createCourseSubmissionInNotion(data: any) {
  const notion = await getUncachableNotionClient();
  
  // First, we need to find or create a database for course submissions
  // For this implementation, we'll search for an existing database or create pages directly
  
  // Search for a database named "Course Submissions"
  const search = await notion.search({
    query: "Course Submissions"
  });

  let databaseId: string;

  // Find a database in the search results (databases are returned as objects with 'database' type)
  const database = search.results.find((result: any) => 
    result.object === 'database' || (result as any).type === 'database'
  );
  
  if (database) {
    databaseId = database.id;
  } else {
    // If no database exists, we'll create pages in the workspace
    // Get the first page to use as parent
    const pages = await notion.search({
      filter: {
        property: "object",
        value: "page"
      },
      page_size: 1
    });

    if (pages.results.length === 0) {
      throw new Error("No pages found in Notion workspace. Please create a 'Course Submissions' database first.");
    }

    // Create a database
    const newDatabase: any = await notion.databases.create({
      parent: {
        type: "page_id",
        page_id: pages.results[0].id
      },
      title: [
        {
          type: "text",
          text: {
            content: "Course Submissions"
          }
        }
      ],
      properties: {
        "Course Name": { title: {} },
        "Instructor": { rich_text: {} },
        "First Name": { rich_text: {} },
        "Last Name": { rich_text: {} },
        "Email": { email: {} },
        "Language": { select: {} },
        "Level": { select: {} },
        "Format": { select: {} },
        "Start Date": { date: {} },
        "Cost": { number: {} },
        "Status": { 
          select: {
            options: [
              { name: "Pending Review", color: "yellow" as const },
              { name: "Approved", color: "green" as const },
              { name: "Rejected", color: "red" as const }
            ]
          }
        }
      }
    } as any);

    databaseId = newDatabase.id;
  }

  // Create the page in the database
  const page = await notion.pages.create({
    parent: {
      database_id: databaseId
    },
    properties: {
      "Course Name": {
        title: [
          {
            text: {
              content: data.courseName
            }
          }
        ]
      },
      "Instructor": {
        rich_text: [
          {
            text: {
              content: data.instructorName
            }
          }
        ]
      },
      "First Name": {
        rich_text: [
          {
            text: {
              content: data.firstName
            }
          }
        ]
      },
      "Last Name": {
        rich_text: [
          {
            text: {
              content: data.lastName
            }
          }
        ]
      },
      "Language": {
        select: {
          name: data.courseLanguage
        }
      },
      "Level": {
        select: {
          name: data.courseLevel
        }
      },
      "Format": {
        select: {
          name: data.courseFormat
        }
      },
      "Start Date": {
        date: {
          start: data.startDate
        }
      },
      "Cost": {
        number: parseFloat(data.courseCost)
      },
      "Status": {
        select: {
          name: "Pending Review"
        }
      }
    },
    children: [
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Instructor Information"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Name: ${data.firstName} ${data.lastName}\nInstructor Name: ${data.instructorName}\n\nBio:\n${data.instructorBio}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Course Details"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Short Description:\n${data.courseDescriptionShort}\n\nLong Description:\n${data.courseDescriptionLong}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Course Settings"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Max Students: ${data.maxStudents}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Number of Classes: ${data.numberOfClasses || 'N/A'}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Classes per Week: ${data.classesPerWeek || 'N/A'}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Week Days: ${data.weekDays?.join(', ') || 'N/A'}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Schedule"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Start Time: ${data.startTime} (${data.timezone})`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Course Length: ${data.courseLength} minutes`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Payment Information"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Payout Option: ${data.payoutOption}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Payout Details: ${data.payoutDetails}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [
            {
              type: "text",
              text: {
                content: "Image URLs"
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Instructor Image: ${data.instructorImageUrl}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Course Hero Image: ${data.courseHeroImageUrl || 'Not provided'}`
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Course Page Image: ${data.coursePageImageUrl || 'Not provided'}`
              }
            }
          ]
        }
      }
    ]
  });

  return page.id;
}
