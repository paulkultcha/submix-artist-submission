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
  
  console.log('Creating Notion page for course submission:', data.courseName);
  
  // Search for the first page we have access to
  const searchResults = await notion.search({ page_size: 1 });
  
  if (!searchResults.results || searchResults.results.length === 0) {
    throw new Error('No accessible pages found in Notion workspace. Please ensure the Notion integration has access to at least one page.');
  }
  
  const parentPageId = searchResults.results[0].id;
  console.log('Using parent page ID:', parentPageId);
  
  // Create a standalone page with all the course submission data
  const page = await notion.pages.create({
    parent: {
      type: "page_id",
      page_id: parentPageId
    },
    properties: {
      title: {
        title: [
          {
            text: {
              content: `Course Submission: ${data.courseName} - ${data.instructorName}`
            }
          }
        ]
      }
    },
    icon: {
      type: "emoji",
      emoji: "📚"
    },
    children: [
      {
        object: "block",
        type: "heading_1",
        heading_1: {
          rich_text: [
            {
              type: "text",
              text: {
                content: data.courseName
              }
            }
          ]
        }
      },
      {
        object: "block",
        type: "callout",
        callout: {
          rich_text: [
            {
              type: "text",
              text: {
                content: `Status: Pending Review | Submitted: ${new Date().toLocaleString()}`
              }
            }
          ],
          icon: {
            type: "emoji",
            emoji: "⏳"
          },
          color: "yellow_background"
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

  console.log('Notion page created successfully. Page ID:', page.id);
  return page.id;
}
