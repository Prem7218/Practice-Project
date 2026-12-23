
export default async function getGroups() {

    const response = await fetch('/groups', {

        method: 'GET',

        credentials: 'include'

    });

    if (!response.ok) {

        throw new Error("Unable to fetch groups");

    }

    const data = await response.json();

    return data.groups;

}